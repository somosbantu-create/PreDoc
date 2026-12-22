import { createHash } from 'crypto';
import path from 'path';
import { getProjectDir, readJsonFile, writeJsonFile } from './data-dir';
import { listDocuments, type Document } from './documents';
import { embedText } from './embeddings';
import { temMotor } from './motores';
import { getEmbedding } from './embeddings-store';
import { autoLinkDocument } from './autolink';

// Índice por trechos. Uma fonte longa (livro, entrevista transcrita, PDF) não cabe num vetor só:
// cada pedaço de ~1500 caracteres ganha o seu, e a busca devolve o pedaço que responde à pergunta.
// O índice é refeito sozinho quando o texto da fonte muda, inclusive se a edição foi no Obsidian.

const TAMANHO = 1500;
const SOBRA = 200;
const MAX_TRECHOS = 600; // ~900 mil caracteres por fonte

export type Trecho = { i: number; f: number; v: number[] };
type Indice = Record<string, { marca: string; trechos: Trecho[] }>;

const arquivo = (projeto: string) => path.join(getProjectDir(projeto), 'indices', 'trechos.json');
const marcaDe = (texto: string) => createHash('sha1').update(texto).digest('hex').slice(0, 16);

// Corta em limites de parágrafo ou frase quando existe um por perto.
export function dividir(texto: string): { i: number; f: number }[] {
  const partes: { i: number; f: number }[] = [];
  let i = 0;
  while (i < texto.length && partes.length < MAX_TRECHOS) {
    let f = Math.min(i + TAMANHO, texto.length);
    if (f < texto.length) {
      const janela = texto.slice(i + TAMANHO * 0.6, f);
      const corte = Math.max(janela.lastIndexOf('\n'), janela.lastIndexOf('. '), janela.lastIndexOf('? '), janela.lastIndexOf('! '));
      if (corte > 0) f = Math.floor(i + TAMANHO * 0.6) + corte + 1;
    }
    partes.push({ i, f });
    if (f >= texto.length) break;
    i = f - SOBRA;
  }
  return partes;
}

let fila: Promise<unknown> = Promise.resolve();

// Garante que toda fonte do projeto tem trechos atualizados. Chamadas simultâneas entram em fila.
export function indexarPendentes(projeto: string): Promise<{ docs: Document[]; indice: Indice }> {
  const vez = fila.then(() => indexar(projeto));
  fila = vez.catch(() => undefined);
  return vez;
}

async function indexar(projeto: string) {
  // Sem motor de embedding configurado, não há o que indexar: a busca segue por palavras.
  if (!(await temMotor('embedding'))) return { docs: await listDocuments(projeto), indice: {} as Indice };
  const [docs, indice] = await Promise.all([listDocuments(projeto), readJsonFile<Indice>(arquivo(projeto), {})]);
  let mudou = false;
  const vivos = new Set(docs.map((d) => d.id));
  for (const id of Object.keys(indice)) {
    if (!vivos.has(id)) {
      delete indice[id];
      mudou = true;
    }
  }
  for (const d of docs) {
    const texto = d.content ?? '';
    if (!texto.trim()) continue;
    const marca = marcaDe(texto);
    if (indice[d.id]?.marca === marca) continue;
    const sensivel = d.metadata?.sensivel === true;
    const trechos: Trecho[] = [];
    try {
      for (const p of dividir(texto)) {
        const v = await embedText(`${d.title}\n${texto.slice(p.i, p.f)}`, 'RETRIEVAL_DOCUMENT', { sensivel });
        trechos.push({ ...p, v: v.map((n) => Math.round(n * 1e5) / 1e5) });
      }
    } catch (e) {
      console.error(`Trechos: não deu para indexar "${d.title}":`, e);
      continue; // tenta de novo na próxima busca
    }
    indice[d.id] = { marca, trechos };
    mudou = true;
    // Fonte que entrou sem vetor (motor desligado na hora, ou ficha criada à mão no Obsidian):
    // ganha o vetor e as relações sugeridas agora.
    if (!(await getEmbedding(projeto, d.id))) {
      try {
        const embedding = await embedText(texto, 'RETRIEVAL_DOCUMENT', { sensivel });
        await autoLinkDocument({ projectSlug: projeto, documentId: d.id, nodeType: 'SOURCE', nodeContent: d.title.slice(0, 60), embedding });
      } catch (e) {
        console.error(`Trechos: "${d.title}" ficou sem relações sugeridas:`, e);
      }
    }
    // Grava a cada fonte: se o servidor cair no meio de um livro, o que já foi feito fica.
    await writeJsonFile(arquivo(projeto), indice);
  }
  if (mudou) await writeJsonFile(arquivo(projeto), indice);
  return { docs, indice };
}
