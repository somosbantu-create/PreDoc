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
  PASTA_DADOS,
  PASTAS_MIDIA,
} from './data-dir';
import { slugify } from './slugify';

// Cada projeto é reconhecido pelo seu 00_projeto/PROJECT.yaml. Não há índice central:
// um arquivo único mexido por vários lados daria conflito de sincronização no Drive.

export type Project = {
  id: string;
  title: string;
  slug: string;
  createdAt: string;
};

type ProjectYaml = {
  id: string;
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
  const pastas = (await fs.readdir(raiz, { withFileTypes: true })).filter((e) => e.isDirectory() && /^[\w.-]+$/.test(e.name));
  const projetos = (await Promise.all(pastas.map((p) => lerProjeto(p.name)))).filter((p): p is Project => p !== null);
  return projetos.sort((a, b) => a.title.localeCompare(b.title));
}

export async function getProject(slugOrId: string): Promise<Project | null> {
  if (/^[\w.-]+$/.test(slugOrId)) {
    const direto = await lerProjeto(slugOrId);
    if (direto) return direto;
  }
  return (await listProjects()).find((p) => p.id === slugOrId) ?? null;
}

const LEIA_ME = (titulo: string) => `# ${titulo}

Pasta de documentário criada pelo DocPrePro.

| Pasta | O que guarda | No computador |
|---|---|---|
| 00_projeto | Fichas, fontes, tratamento, tarefas, grafo e índices que a ferramenta lê | Marque como **disponível off-line** no Drive |
| 01_pesquisa | PDFs, livros, acervo, referências | Só na nuvem |
| 02_captacao | Brutos de vídeo e áudio, de preferência em subpastas AAAAMMDD_local | Só na nuvem |
| 03_montagem | Projetos do Premiere e do After Effects | Só na nuvem (off-line só durante a montagem) |
| 04_saidas | Cortes, renders e entregas | Só na nuvem |

Arquivos gerados levam a data invertida no começo do nome, como 20261221_dossie.md.
`;

export async function createProject(title: string): Promise<Project> {
  const trimmed = title.trim();
  if (!trimmed) throw new Error('Title is required');

  const ano = new Date().getFullYear();
  const base = `${ano}_${slugify(trimmed).slice(0, 50)}`;
  let slug = base;
  let n = 2;
  while (await fs.stat(getProjectRoot(slug)).then(() => true, () => false)) {
    slug = `${base}-${n}`;
    n += 1;
  }

  const agora = new Date().toISOString();
  const dados: ProjectYaml = { id: randomUUID(), titulo: trimmed, tipo: 'documentario', criado_em: agora, status: 'pre-producao', prazo: null };

  const raiz = getProjectRoot(slug);
  for (const p of [PASTA_DADOS, ...PASTAS_MIDIA]) await fs.mkdir(path.join(raiz, p), { recursive: true });
  await ensureProjectTree(slug);
  await gravarArquivo(getProjectFilePath(slug), yaml.dump(dados));
  await gravarArquivo(path.join(raiz, 'LEIA-ME.md'), LEIA_ME(trimmed));

  // Índice legível por planilha, como o projetos.csv da Ybrida. Só recebe linhas novas.
  const csv = path.join(getDataDir(), 'projetos.csv');
  const existe = await fs.stat(csv).then(() => true, () => false);
  const linha = [agora.slice(0, 10), `"${trimmed.replace(/"/g, '""')}"`, slug, 'pre-producao', raiz].join(',');
  await fs.appendFile(csv, (existe ? '' : 'criado_em,titulo,pasta,status,caminho\n') + linha + '\n', 'utf-8');

  return { id: dados.id, title: trimmed, slug, createdAt: agora };
}
