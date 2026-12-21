import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { randomUUID } from 'crypto';

// Molde de pastas de um documentário (decidido em 21/12/2026):
//
//   <raiz>/<AAAA>_<nome>/
//     00_projeto/    espelhado no computador (Drive: "disponível off-line")
//                    fichas, fontes, tratamento, tarefas, grafo, assistentes, índices
//     01_pesquisa/   só nuvem: PDFs, livros, acervo, referências
//     02_captacao/   só nuvem: brutos de vídeo e áudio
//     03_montagem/   só nuvem: projetos do Premiere e do After Effects
//     04_saidas/     só nuvem: cortes, renders e entregas
//
// A raiz vem de DOCPREPRO_DATA_DIR (ex.: H:\Meu Drive\Documentarios).

export const PASTA_DADOS = '00_projeto';
export const PASTAS_MIDIA = ['01_pesquisa', '02_captacao', '03_montagem', '04_saidas'] as const;

export function getDataDir(): string {
  return process.env.DOCPREPRO_DATA_DIR || path.join(os.homedir(), 'DocPrePro');
}

// Pasta inteira do projeto (dados + mídias).
export function getProjectRoot(slug: string): string {
  if (!/^[\w.-]+$/.test(slug)) throw new Error(`Projeto inválido: ${slug}`);
  return path.join(getDataDir(), slug);
}

// Pasta dos dados que a ferramenta lê e escreve (a parte espelhada).
export function getProjectDir(slug: string): string {
  return path.join(getProjectRoot(slug), PASTA_DADOS);
}

export function getProjectFilePath(slug: string): string {
  return path.join(getProjectDir(slug), 'PROJECT.yaml');
}

export function getDocumentsDir(slug: string): string {
  return path.join(getProjectDir(slug), 'fontes');
}

export function getGraphDir(slug: string): string {
  return path.join(getProjectDir(slug), 'grafo');
}

export function getNodesFilePath(slug: string): string {
  return path.join(getGraphDir(slug), 'nodes.json');
}

export function getEdgesFilePath(slug: string): string {
  return path.join(getGraphDir(slug), 'edges.json');
}

export function getEmbeddingsFilePath(slug: string): string {
  return path.join(getProjectDir(slug), 'indices', 'embeddings.json');
}

export function getCanvasFilePath(slug: string): string {
  return path.join(getProjectDir(slug), 'canvas', 'canvas.json');
}

export async function ensureProjectTree(slug: string): Promise<void> {
  await fs.mkdir(getDocumentsDir(slug), { recursive: true });
  await fs.mkdir(getGraphDir(slug), { recursive: true });
  await fs.mkdir(path.dirname(getEmbeddingsFilePath(slug)), { recursive: true });
  await fs.mkdir(path.dirname(getCanvasFilePath(slug)), { recursive: true });
}

export async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw error;
  }
}

// Grava num arquivo temporário e depois renomeia: o Drive nunca sobe um arquivo pela metade.
export async function gravarArquivo(filePath: string, conteudo: string | Buffer): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = path.join(path.dirname(filePath), `.~${path.basename(filePath)}.${randomUUID().slice(0, 8)}.tmp`);
  await fs.writeFile(tmp, conteudo, typeof conteudo === 'string' ? 'utf-8' : undefined);
  try {
    await fs.rename(tmp, filePath);
  } catch (e) {
    await fs.unlink(tmp).catch(() => null);
    throw e;
  }
}

export async function writeJsonFile(filePath: string, data: unknown): Promise<void> {
  await gravarArquivo(filePath, JSON.stringify(data, null, 2));
}
