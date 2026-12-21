import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import yaml from 'js-yaml';
import {
  ensureProjectTree,
  getDataDir,
  getProjectFilePath,
  getProjectRoot,
  gravarArquivo,
  CODIGO_PROJETO,
  PASTAS_MIDIA,
  SLUG_VALIDO,
} from './data-dir';
import { slugify } from './slugify';

// Cada projeto da ferramenta é reconhecido pelo PROJECT.yaml na sua pasta de dados.
// Projetos do estúdio sem esse arquivo (clipes, cursos etc.) são ignorados e nunca tocados. Não há índice central:
// um arquivo único mexido por vários lados daria conflito de sincronização no Drive.

export type Project = {
  id: string;
  title: string;
  slug: string;
  createdAt: string;
};

type ProjectYaml = {
  id: string;
  numero?: string;
  titulo: string;
  tipo: 'documentario';
  criado_em: string;
  status: string;
  responsavel?: string;
  prazo?: string | null;
};

async function lerProjeto(slug: string): Promise<Project | null> {
  try {
    const y = yaml.load(await fs.readFile(getProjectFilePath(slug), 'utf-8')) as ProjectYaml;
    return { id: y.id, title: y.titulo, slug, createdAt: y.criado_em };
  } catch {
    return null;
  }
}

export async function listProjects(): Promise<Project[]> {
  const raiz = getDataDir();
  await fs.mkdir(raiz, { recursive: true });
  const pastas = (await fs.readdir(raiz, { withFileTypes: true })).filter((e) => e.isDirectory() && SLUG_VALIDO.test(e.name));
  const projetos = (await Promise.all(pastas.map((p) => lerProjeto(p.name)))).filter((p): p is Project => p !== null);
  return projetos.sort((a, b) => a.title.localeCompare(b.title));
}

export async function getProject(slugOrId: string): Promise<Project | null> {
  if (SLUG_VALIDO.test(slugOrId)) {
    const direto = await lerProjeto(slugOrId);
    if (direto) return direto;
  }
  return (await listProjects()).find((p) => p.id === slugOrId) ?? null;
}

// Próximo número da sequência do estúdio, olhando PROJECTS e o ARCHIVES ao lado.
async function proximoNumero(): Promise<string> {
  const raiz = getDataDir();
  let maior = 0;
  for (const dir of [raiz, path.join(path.dirname(raiz), 'ARCHIVES')]) {
    for (const nome of await fs.readdir(dir).catch(() => [] as string[])) {
      const m = nome.match(/^(\d{4})_/);
      if (m) maior = Math.max(maior, Number(m[1]));
    }
  }
  return String(maior + 1).padStart(4, '0');
}

export async function createProject(title: string): Promise<Project> {
  const trimmed = title.trim();
  if (!trimmed) throw new Error('Title is required');

  const numero = await proximoNumero();
  const nome = slugify(trimmed).toUpperCase().slice(0, 40);
  const slug = `${numero}_${CODIGO_PROJETO}_${nome}`;
  if (await fs.stat(getProjectRoot(slug)).then(() => true, () => false)) throw new Error(`Já existe ${slug}`);

  const agora = new Date().toISOString();
  const dados: ProjectYaml = { id: randomUUID(), numero, titulo: trimmed, tipo: 'documentario', criado_em: agora, status: 'pre-producao', prazo: null };

  const raiz = getProjectRoot(slug);
  for (const p of PASTAS_MIDIA) await fs.mkdir(path.join(raiz, p), { recursive: true });
  await ensureProjectTree(slug);
  await gravarArquivo(getProjectFilePath(slug), yaml.dump(dados));

  return { id: dados.id, title: trimmed, slug, createdAt: agora };
}
