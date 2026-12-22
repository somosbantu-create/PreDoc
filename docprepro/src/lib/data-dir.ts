import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { randomUUID } from 'crypto';

// Cada documentário é um projeto do estúdio (decidido com o Vini em 21/12/2026):
//
//   H:\Meu Drive\estudio\PROJECTS\DOC-004_NOME\
//     0_DOC\           briefing, contratos, 00_Index_Projeto.md
//       docprepro\     dados da ferramenta: a única pasta marcada como disponível off-line
//     1_IMAGENS\ 2_VIDEOS\ 3_AUDIOS\ 4_EDIT\ 5_FINAL\ _RECEBIDO\   só nuvem (séries: EP01_NOME\ com as mesmas pastas)
//
// Padrão de nome desde 21/12/2026: TIPO-NNN_NOME (DOC, MOT, AUT, SRV), numeração por tipo. Tudo aqui vem do .env,
// com o padrão do estúdio quando a variável não existe.

const lista = (v: string | undefined, padrao: string[]) =>
  v ? v.split(',').map((x) => x.trim()).filter(Boolean) : padrao;

export const PASTA_DADOS = process.env.DOCPREPRO_PASTA_DADOS || '0_DOC/docprepro';
export const PASTAS_MIDIA = lista(process.env.DOCPREPRO_PASTAS_MIDIA, ['0_DOC', '1_IMAGENS', '2_VIDEOS', '3_AUDIOS', '4_EDIT', '5_FINAL', '_RECEBIDO']);
export const CODIGO_PROJETO = process.env.DOCPREPRO_CODIGO || 'DOC';
export const PASTA_INDICE = process.env.DOCPREPRO_PASTA_INDICE || '0_DOC';

// Para onde vai um arquivo enviado pela ferramenta, por tipo: "video=2_VIDEOS,audio=3_AUDIOS,..."
export const DESTINO_POR_TIPO: Record<string, string> = Object.fromEntries(
  lista(process.env.DOCPREPRO_DESTINO, ['video=2_VIDEOS', 'audio=3_AUDIOS', 'imagem=1_IMAGENS', 'outro=0_DOC']).map((par) => par.split('='))
);

export function getDataDir(): string {
  return process.env.DOCPREPRO_DATA_DIR || path.join(os.homedir(), 'DocPrePro');
}

// Pasta inteira do projeto (dados + mídias).
export const SLUG_VALIDO = /^[\w.+-]+$/;

export function getProjectRoot(slug: string): string {
  if (!SLUG_VALIDO.test(slug) || slug.startsWith('.')) throw new Error(`Projeto inválido: ${slug}`);
  return path.join(getDataDir(), slug);
}

// Pasta dos dados que a ferramenta lê e escreve (a parte espelhada).
export function getProjectDir(slug: string): string {
  return path.join(getProjectRoot(slug), ...PASTA_DADOS.split('/'));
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

const PASSAGEIRO = ['EPERM', 'EBUSY', 'EACCES'];

export async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  for (let tentativa = 0; ; tentativa++) {
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(raw) as T;
    } catch (error) {
      const codigo = (error as NodeJS.ErrnoException).code ?? '';
      if (codigo === 'ENOENT') return fallback;
      // O Drive pode segurar o arquivo por um instante enquanto sincroniza.
      if (tentativa < 6 && PASSAGEIRO.includes(codigo)) {
        await new Promise((r) => setTimeout(r, 40 * 2 ** tentativa));
        continue;
      }
      throw error;
    }
  }
}

// Fila por arquivo: quem lê, altera e grava o mesmo JSON entra em ordem. Sem isso, duas ações
// ao mesmo tempo (duas fontes coletadas juntas, por exemplo) perdem uma das alterações.
const filas = new Map<string, Promise<unknown>>();
export function comTrava<T>(chave: string, fn: () => Promise<T>): Promise<T> {
  const vez = (filas.get(chave) ?? Promise.resolve()).then(fn, fn);
  const fim = vez.catch(() => undefined);
  filas.set(chave, fim);
  void fim.then(() => {
    if (filas.get(chave) === fim) filas.delete(chave);
  });
  return vez;
}

// Grava num arquivo temporário e depois renomeia: o Drive nunca sobe um arquivo pela metade.
export async function gravarArquivo(filePath: string, conteudo: string | Buffer): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = path.join(path.dirname(filePath), `.~${path.basename(filePath)}.${randomUUID().slice(0, 8)}.tmp`);
  await fs.writeFile(tmp, conteudo, typeof conteudo === 'string' ? 'utf-8' : undefined);
  // No Windows, o Drive, o antivírus ou outro leitor podem segurar o arquivo por um instante,
  // e a troca falha com EPERM ou EBUSY. Tenta de novo algumas vezes antes de desistir.
  for (let tentativa = 0; ; tentativa++) {
    try {
      await fs.rename(tmp, filePath);
      return;
    } catch (e) {
      const codigo = (e as NodeJS.ErrnoException).code ?? '';
      if (tentativa < 8 && PASSAGEIRO.includes(codigo)) {
        await new Promise((r) => setTimeout(r, 40 * 2 ** tentativa));
        continue;
      }
      await fs.unlink(tmp).catch(() => null);
      throw e;
    }
  }
}

export async function writeJsonFile(filePath: string, data: unknown): Promise<void> {
  await gravarArquivo(filePath, JSON.stringify(data, null, 2));
}
