import { randomUUID } from 'crypto';
import {
  ensureProjectTree,
  getProjectFilePath,
  getProjectsIndexPath,
  readJsonFile,
  writeJsonFile,
} from './data-dir';
import { slugify } from './slugify';

export type Project = {
  id: string;
  title: string;
  slug: string;
  createdAt: string;
};

async function readIndex(): Promise<Project[]> {
  return readJsonFile<Project[]>(getProjectsIndexPath(), []);
}

async function writeIndex(projects: Project[]): Promise<void> {
  await writeJsonFile(getProjectsIndexPath(), projects);
}

export async function listProjects(): Promise<Project[]> {
  const projects = await readIndex();
  return [...projects].sort((a, b) => a.title.localeCompare(b.title));
}

export async function getProject(slugOrId: string): Promise<Project | null> {
  const projects = await readIndex();
  return projects.find((p) => p.slug === slugOrId || p.id === slugOrId) ?? null;
}

export async function createProject(title: string): Promise<Project> {
  const trimmed = title.trim();
  if (!trimmed) throw new Error('Title is required');

  const projects = await readIndex();
  const base = slugify(trimmed);
  let slug = base;
  let counter = 2;
  while (projects.some((p) => p.slug === slug)) {
    slug = `${base}-${counter}`;
    counter += 1;
  }

  const project: Project = {
    id: randomUUID(),
    title: trimmed,
    slug,
    createdAt: new Date().toISOString(),
  };

  await ensureProjectTree(slug);
  await writeJsonFile(getProjectFilePath(slug), project);

  projects.push(project);
  await writeIndex(projects);

  return project;
}
