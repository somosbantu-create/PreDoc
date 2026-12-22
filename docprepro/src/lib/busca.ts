import type { Document } from './documents';
import { embedText } from './embeddings';
import { cosineSimilarity } from './similarity';
import { indexarPendentes } from './trechos';

export type Achado = {
  doc: Document;
  similaridade: number;
  // Os pedaços da fonte que mais respondem à consulta, na ordem em que aparecem nela.
  trecho: string;
};

// Busca semântica nas fontes do projeto, por trechos. Usada pela busca e pelos assistentes.
export async function buscarFontes(projeto: string, consulta: string, k = 5, trechosPorFonte = 2): Promise<Achado[]> {
  const { docs, indice } = await indexarPendentes(projeto);
  const comTrechos = docs.filter((d) => indice[d.id]?.trechos.length);
  if (!comTrechos.length) return [];
  const vetor = await embedText(consulta, 'RETRIEVAL_QUERY');
  return comTrechos
    .map((doc) => {
      const pontuados = indice[doc.id].trechos
        .map((t) => ({ t, s: cosineSimilarity(vetor, t.v) }))
        .sort((a, b) => b.s - a.s);
      const melhores = pontuados.slice(0, trechosPorFonte).sort((a, b) => a.t.i - b.t.i);
      const partes: string[] = [];
      let fim = -1;
      for (const { t } of melhores) {
        // Trechos vizinhos se sobrepõem: emenda sem repetir.
        if (t.i <= fim) partes[partes.length - 1] += doc.content.slice(fim, t.f);
        else partes.push(doc.content.slice(t.i, t.f).trim());
        fim = t.f;
      }
      return { doc, similaridade: pontuados[0].s, trecho: partes.join('\n[...]\n') };
    })
    .sort((a, b) => b.similaridade - a.similaridade)
    .slice(0, k);
}
