import fs from 'fs/promises';
import os from 'os';
import path from 'path';

export function getDataDir(): string {
  return process.env.DOCPREPRO_DATA_DIR || path.join(os.homedir(), 'DocPrePro');
}

export function getProjectsIndexPath(): string {
  return path.join(getDataDir(), 'projects.json');
}

export function getProjectDir(slug: string): string {
  return path.join(getDataDir(), 'projects', slug);
}

export function getProjectFilePath(slug: string): string {
  return path.join(getProjectDir(slug), 'project.json');
}

export function getDocumentsDir(slug: string): string {
  return path.join(getProjectDir(slug), 'documents');
}

export function getGraphDir(slug: string): string {
  return path.join(getProjectDir(slug), 'graph');
}

export function getNodesFilePath(slug: string): string {
  return path.join(getGraphDir(slug), 'nodes.json');
}

export function getEdgesFilePath(slug: string): string {
  return path.join(getGraphDir(slug), 'edges.json');
}

export function getEmbeddingsFilePath(slug: string): string {
  return path.join(getProjectDir(slug), 'embeddings', 'documents.json');
}

export function getCanvasFilePath(slug: string): string {
  return path.join(getProjectDir(slug), 'canvas', 'canvas.json');
}

export async function ensureProjectTree(slug: string): Promise<void> {
  await fs.mkdir(getDataDir(), { recursive: true });
  await fs.mkdir(getDocumentsDir(slug), { recursive: true });
  await fs.mkdir(getGraphDir(slug), { recursive: true });
  await fs.mkdir(path.dirname(getEmbeddingsFilePath(slug)), { recursive: true });
  await fs.mkdir(path.dirname(getCanvasFilePath(slug)), { recursive: true });
}

export async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch (error: any) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

export async function writeJsonFile(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}
