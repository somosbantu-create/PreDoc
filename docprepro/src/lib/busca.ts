import type { Document } from './documents';
import { embedText } from './embeddings';
import { cosineSimilarity } from './similarity';
import { dividir, indexarPendentes } from './trechos';

export type Achado = {
  doc: Document;
  similaridade: number;
  // Os pedaços da fonte que mais respondem à consulta, na ordem em que aparecem nela.
  trecho: string;
  modo: 'significado' | 'palavras';
};

// Junta os melhores trechos de uma fonte, na ordem do texto, sem repetir a sobra entre vizinhos.
function montarTrecho(doc: Document, melhores: { i: number; f: number }[]) {
  const partes: string[] = [];
  let fim = -1;
  for (const t of [...melhores].sort((a, b) => a.i - b.i)) {
    if (t.i <= fim) partes[partes.length - 1] += doc.content.slice(fim, t.f);
    else partes.push(doc.content.slice(t.i, t.f).trim());
    fim = t.f;
  }
  return partes.join('\n[...]\n');
}

// Busca nas fontes do projeto, por trechos. Com motor de embedding, compara significado.
// Sem motor (ou se ele falhar), cai para a busca por palavras, que não depende de nada.
export async function buscarFontes(projeto: string, consulta: string, k = 5, trechosPorFonte = 2): Promise<Achado[]> {
  const { docs, indice } = await indexarPendentes(projeto);
  const comTrechos = docs.filter((d) => indice[d.id]?.trechos.length);
  if (comTrechos.length) {
    try {
      const vetor = await embedText(consulta, 'RETRIEVAL_QUERY');
      return comTrechos
        .map((doc) => {
          const pontuados = indice[doc.id].trechos.map((t) => ({ t, s: cosineSimilarity(vetor, t.v) })).sort((a, b) => b.s - a.s);
          return {
            doc,
            similaridade: pontuados[0].s,
            trecho: montarTrecho(doc, pontuados.slice(0, trechosPorFonte).map((p) => p.t)),
            modo: 'significado' as const,
          };
        })
        .sort((a, b) => b.similaridade - a.similaridade)
        .slice(0, k);
    } catch (e) {
      console.warn('Busca por significado indisponível, usando palavras:', e instanceof Error ? e.message : e);
    }
  }
  return buscarPorPalavras(docs, consulta, k, trechosPorFonte);
}

const VAZIAS = new Set(
  'a o as os um uma uns umas de do da dos das em no na nos nas por para com sem que e ou se foi era ser sao como mais mas ao aos pela pelo pelas pelos sua seu suas seus qual quais quando onde quem sobre entre ate isso esse essa este esta the of and'.split(
    ' '
  )
);

// Minúsculas, sem acento, sem plural simples. "Moagens" e "moagem" viram a mesma palavra.
export function palavras(texto: string): string[] {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length > 2 && !VAZIAS.has(p))
    .map((p) => p.replace(/(oes|aes|ais|eis|ns|s)$/, (m) => (m === 'ns' ? 'm' : m === 's' ? '' : m.slice(0, 1))));
}

// BM25 sobre os trechos: palavra rara na coleção vale mais, trecho comprido não leva vantagem.
function buscarPorPalavras(docs: Document[], consulta: string, k: number, trechosPorFonte: number): Achado[] {
  const termos = [...new Set(palavras(consulta))];
  if (!termos.length) return [];
  const trechos = docs.flatMap((doc) =>
    dividir(doc.content ?? '').map((t) => {
      const lista = palavras(`${doc.title} ${doc.content.slice(t.i, t.f)}`);
      const conta = new Map<string, number>();
      for (const p of lista) conta.set(p, (conta.get(p) ?? 0) + 1);
      return { doc, t, conta, tamanho: lista.length };
    })
  );
  if (!trechos.length) return [];
  const media = trechos.reduce((s, x) => s + x.tamanho, 0) / trechos.length;
  const idf = new Map(
    termos.map((termo) => {
      const n = trechos.filter((x) => x.conta.has(termo)).length;
      return [termo, Math.log(1 + (trechos.length - n + 0.5) / (n + 0.5))];
    })
  );
  const maximo = termos.reduce((s, termo) => s + (idf.get(termo) ?? 0) * 2.2, 0) || 1;
  const porDoc = new Map<string, { doc: Document; pontuados: { t: { i: number; f: number }; s: number }[] }>();
  for (const x of trechos) {
    let s = 0;
    for (const termo of termos) {
      const f = x.conta.get(termo) ?? 0;
      if (f) s += ((idf.get(termo) ?? 0) * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * x.tamanho) / media));
    }
    if (!s) continue;
    const item = porDoc.get(x.doc.id) ?? { doc: x.doc, pontuados: [] };
    item.pontuados.push({ t: x.t, s });
    porDoc.set(x.doc.id, item);
  }
  return [...porDoc.values()]
    .map(({ doc, pontuados }) => {
      pontuados.sort((a, b) => b.s - a.s);
      return {
        doc,
        // Fração da pontuação máxima possível: 1 seria um trecho com todas as palavras da consulta.
        similaridade: Math.min(1, pontuados[0].s / maximo),
        trecho: montarTrecho(doc, pontuados.slice(0, trechosPorFonte).map((p) => p.t)),
        modo: 'palavras' as const,
      };
    })
    .sort((a, b) => b.similaridade - a.similaridade)
    .slice(0, k);
}
