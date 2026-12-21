import { ensureProjectTree, getCanvasFilePath, readJsonFile, writeJsonFile } from './data-dir';

export async function getCanvasSnapshot(projectSlug: string): Promise<unknown | null> {
  return readJsonFile<unknown | null>(getCanvasFilePath(projectSlug), null);
}

export async function saveCanvasSnapshot(projectSlug: string, snapshot: unknown): Promise<void> {
  await ensureProjectTree(projectSlug);
  await writeJsonFile(getCanvasFilePath(projectSlug), snapshot);
}
