import { comTrava, ensureProjectTree, getEmbeddingsFilePath, readJsonFile, writeJsonFile } from './data-dir';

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
  return comTrava(`embeddings:${projectSlug}`, async () => {
    await ensureProjectTree(projectSlug);
    const all = await getAllEmbeddings(projectSlug);
    all[documentId] = vector;
    await writeJsonFile(getEmbeddingsFilePath(projectSlug), all);
  });
}

export async function removeEmbedding(projectSlug: string, documentId: string): Promise<void> {
  return comTrava(`embeddings:${projectSlug}`, async () => {
    const all = await getAllEmbeddings(projectSlug);
    if (!(documentId in all)) return;
    delete all[documentId];
    await writeJsonFile(getEmbeddingsFilePath(projectSlug), all);
  });
}
