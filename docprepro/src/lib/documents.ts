import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import matter from 'gray-matter';
import { ensureProjectTree, getDocumentsDir, getProjectDir, gravarArquivo } from './data-dir';
import { slugify } from './slugify';

export type DocumentType = 'youtube' | 'web' | 'academic' | string;

export type DocumentInput = {
  title: string;
  content: string;
  type: DocumentType;
  source_url?: string | null;
  metadata?: Record<string, unknown>;
};

export type Document = DocumentInput & {
  id: string;
  createdAt: string;
};

function fileNameFor(doc: Pick<Document, 'id' | 'title'>): string {
  return `${doc.id}--${slugify(doc.title).slice(0, 60)}.md`;
}

async function readDocFile(projectSlug: string, fileName: string): Promise<Document> {
  const raw = await fs.readFile(`${getDocumentsDir(projectSlug)}/${fileName}`, 'utf-8');
  const parsed = matter(raw);
  const data = parsed.data as Omit<Document, 'content'>;
  return { ...data, content: parsed.content.trim() };
}

export async function createDocument(projectSlug: string, input: DocumentInput): Promise<Document> {
  await ensureProjectTree(projectSlug);

  const doc: Document = {
    id: randomUUID(),
    title: input.title,
    content: input.content,
    type: input.type,
    source_url: input.source_url ?? null,
    metadata: input.metadata ?? {},
    createdAt: new Date().toISOString(),
  };

  const { content, ...frontmatter } = doc;
  const fileContents = matter.stringify(content, frontmatter);
  const filePath = `${getDocumentsDir(projectSlug)}/${fileNameFor(doc)}`;
  await gravarArquivo(filePath, fileContents);

  return doc;
}

export async function listDocuments(projectSlug: string): Promise<Document[]> {
  await ensureProjectTree(projectSlug);
  const dir = getDocumentsDir(projectSlug);
  const files = await fs.readdir(dir);
  const mdFiles = files.filter((f) => f.endsWith('.md'));
  const docs = await Promise.all(mdFiles.map((f) => readDocFile(projectSlug, f)));
  return docs.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getDocument(projectSlug: string, id: string): Promise<Document | null> {
  const docs = await listDocuments(projectSlug);
  return docs.find((d) => d.id === id) ?? null;
}

// Tira uma fonte do projeto. Nada é apagado de verdade: a ficha vai para .trash/ dentro da pasta
// de dados (regra do estúdio), de onde dá para trazer de volta à mão.
export async function removerDocumento(projectSlug: string, id: string): Promise<boolean> {
  const dir = getDocumentsDir(projectSlug);
  const arquivo = (await fs.readdir(dir)).find((f) => f.startsWith(`${id}--`) && f.endsWith('.md'));
  if (!arquivo) return false;
  const lixo = path.join(getProjectDir(projectSlug), '.trash', 'fontes');
  await fs.mkdir(lixo, { recursive: true });
  await fs.rename(path.join(dir, arquivo), path.join(lixo, arquivo));
  return true;
}
