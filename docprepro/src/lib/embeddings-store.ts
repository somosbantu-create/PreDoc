import { ensureProjectTree, getEmbeddingsFilePath, readJsonFile, writeJsonFile } from './data-dir';

export type EmbeddingsMap = Record<string, number[]>;

export async function getAllEmbeddings(projectSlug: string): Promise<EmbeddingsMap> {
  return readJsonFile<EmbeddingsMap>(getEmbeddingsFilePath(projectSlug), {});
}

export async function getEmbedding(projectSlug: string, documentId: string): Promise<number[] | null> {
  const all = await getAllEmbeddings(projectSlug);
  return all[documentId] ?? null;
}

export async function setEmbedding(
  projectSlug: string,
  documentId: string,
  vector: number[]
): Promise<void> {
  await ensureProjectTree(projectSlug);
  const all = await getAllEmbeddings(projectSlug);
  all[documentId] = vector;
  await writeJsonFile(getEmbeddingsFilePath(projectSlug), all);
}
