import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import yaml from 'js-yaml';
import matter from 'gray-matter';
import {
  ensureProjectTree,
  getDataDir,
  getProjectFilePath,
  getProjectRoot,
  gravarArquivo,
  CODIGO_PROJETO,
  PASTA_INDICE,
  PASTAS_MIDIA,
  SLUG_VALIDO,
} from './data-dir';
import { slugify } from './slugify';
import { salvarFichaProjeto, type FichaProjeto } from './projeto-ficha';
import { criarTarefasModelo } from './tarefas';

// Cada projeto da ferramenta é reconhecido pelo PROJECT.yaml na sua pasta de dados.
// Projetos do estúdio sem esse arquivo (clipes, cursos etc.) são ignorados e nunca tocados. Não há índice central:
// um arquivo único mexido por vários lados daria conflito de sincronização no Drive.

export type Project = {
  id: string;
  title: string;
  slug: string;
  createdAt: string;
  cliente?: string | null;
};

type ProjectYaml = {
  id: string;
  numero?: string;
  cliente?: string | null;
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
    return { id: y.id, title: y.titulo, slug, createdAt: y.criado_em, cliente: y.cliente ?? null };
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

// Próximo número do tipo (DOC-001, DOC-002...), olhando PROJECTS, ARCHIVES e ARCHIVES\\PROJETOS.
// Padrão do estúdio desde 21/12/2026: TIPO-NNN_NOME, com numeração própria para cada tipo (DOC, MOT, AUT, SRV).
async function proximoNumero(): Promise<string> {
  const raiz = getDataDir();
  const padrao = new RegExp(`^${CODIGO_PROJETO}-(\\d{3})`);
  let maior = 0;
  for (const dir of [raiz, path.join(path.dirname(raiz), 'ARCHIVES'), path.join(path.dirname(raiz), 'ARCHIVES', 'PROJETOS')]) {
    for (const nome of await fs.readdir(dir).catch(() => [] as string[])) {
      const m = nome.match(padrao);
      if (m) maior = Math.max(maior, Number(m[1]));
    }
  }
  // O registro do estúdio também conta: um número nunca é reaproveitado.
  const cofre = process.env.DOCPREPRO_VAULT_DIR;
  if (cofre) {
    const reg = await fs.readFile(path.join(cofre, 'AREAS', 'studio-ops', 'Registro_de_Projetos.md'), 'utf-8').catch(() => '');
    // Linhas de projeto ("| DOC-003_ABOLICIONISTAS | ...") e a coluna "Próximo" da tabela de tipos ("| DOC | ... | DOC-004 |").
    for (const m of reg.matchAll(new RegExp(`^\\|\\s*${CODIGO_PROJETO}-(\\d{3})`, 'gm'))) maior = Math.max(maior, Number(m[1]));
    for (const m of reg.matchAll(new RegExp(`^\\|\\s*${CODIGO_PROJETO}\\s*\\|.*\\|\\s*${CODIGO_PROJETO}-(\\d{3})\\s*\\|\\s*$`, 'gm'))) maior = Math.max(maior, Number(m[1]) - 1);
  }
  return String(maior + 1).padStart(3, '0');
}

export type OpcoesProjeto = {
  cliente?: string;
  nome?: string;
  prazo?: string;
  // Vindos do começo de projeto do estúdio: já entram na ficha.
  tema?: string;
  pergunta?: string;
  briefing?: string;
};

// Leva o que veio no pedido para a ficha do projeto, para o Painel e o índice já nascerem preenchidos.
async function semearFicha(slug: string, o: OpcoesProjeto) {
  const patch: Partial<FichaProjeto> = {};
  if (o.prazo?.trim()) patch.prazoEntrega = o.prazo.trim();
  if (o.tema?.trim()) patch.tema = o.tema.trim();
  if (o.pergunta?.trim()) patch.pergunta = o.pergunta.trim();
  if (o.briefing?.trim()) patch.notas = o.briefing.trim();
  if (Object.keys(patch).length) await salvarFichaProjeto(slug, patch);
}

export async function createProject(title: string, opcoes: OpcoesProjeto = {}): Promise<Project> {
  const trimmed = title.trim();
  if (!trimmed) throw new Error('Title is required');

  const numero = await proximoNumero();
  const nome = slugify(opcoes.nome?.trim() || trimmed).toUpperCase().slice(0, 40);
  const cliente = opcoes.cliente?.trim() ? `${slugify(opcoes.cliente).toUpperCase()}_` : '';
  const slug = `${CODIGO_PROJETO}-${numero}_${cliente}${nome}`.slice(0, 60).replace(/[-_]+$/, '');
  if (await fs.stat(getProjectRoot(slug)).then(() => true, () => false)) throw new Error(`Já existe ${slug}`);

  const agora = new Date().toISOString();
  const dados: ProjectYaml = { id: randomUUID(), numero, titulo: trimmed, tipo: 'documentario', criado_em: agora, status: 'pre-producao', prazo: opcoes.prazo?.trim() || null, cliente: opcoes.cliente?.trim() || null };

  const raiz = getProjectRoot(slug);
  for (const p of PASTAS_MIDIA) await fs.mkdir(path.join(raiz, p), { recursive: true });
  await ensureProjectTree(slug);
  await gravarArquivo(getProjectFilePath(slug), yaml.dump(dados));
  await semearFicha(slug, opcoes);

  // O projeto já nasce com o cronograma de pré-produção. Com prazo de entrega, a pré ocupa
  // no máximo 40% do tempo até a entrega (e nunca mais que os 60 dias do modelo).
  let dias = 60;
  const entrega = opcoes.prazo ? Date.parse(opcoes.prazo) : NaN;
  if (!Number.isNaN(entrega)) dias = Math.min(60, Math.floor(((entrega - Date.now()) / 86_400_000) * 0.4));
  await criarTarefasModelo(slug, new Date(), process.env.DOCPREPRO_RESPONSAVEL || 'Vini', dias).catch((e) =>
    console.error('Cronograma:', e)
  );

  return { id: dados.id, title: trimmed, slug, createdAt: agora, cliente: dados.cliente };
}

// Liga a ferramenta a um documentário que já existe no estúdio (ex.: DOC-003_ABOLICIONISTAS).
// Só cria a pasta de dados; não mexe em nada do que já está no projeto.
export async function adotarProjeto(pasta: string, titulo?: string, opcoes: OpcoesProjeto = {}): Promise<Project> {
  const slug = pasta.trim();
  const raiz = getProjectRoot(slug);
  if (!(await fs.stat(raiz).then((s) => s.isDirectory(), () => false))) throw new Error(`Pasta não encontrada: ${raiz}`);
  if (await lerProjeto(slug)) throw new Error(`${slug} já está na ferramenta`);
  const numero = slug.match(new RegExp(`^${CODIGO_PROJETO}-(\\d{3})`))?.[1];
  if (!numero) throw new Error(`Só documentários (${CODIGO_PROJETO}-NNN) podem ser adotados`);
  const agora = new Date().toISOString();
  const nomeLegivel = slug.replace(/^[A-Z]{3}-\d{3}_/, '').replace(/[-_]+/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
  const dados: ProjectYaml = {
    id: randomUUID(),
    numero,
    titulo: titulo?.trim() || nomeLegivel,
    tipo: 'documentario',
    criado_em: agora,
    status: 'pre-producao',
    prazo: opcoes.prazo?.trim() || null,
    cliente: opcoes.cliente?.trim() || null,
  };
  // O índice do estúdio pode já ter prazo e cliente: a ficha começa com eles.
  try {
    const { data } = matter(await fs.readFile(path.join(raiz, PASTA_INDICE, '00_Index_Projeto.md'), 'utf-8'));
    const due = data.due_date instanceof Date ? data.due_date.toISOString().slice(0, 10) : data.due_date;
    if (!opcoes.prazo && typeof due === 'string' && due) opcoes = { ...opcoes, prazo: due };
    if (!dados.cliente && typeof data.cliente === 'string' && data.cliente) dados.cliente = data.cliente;
    if (!titulo?.trim() && typeof data.title === 'string' && data.title) dados.titulo = data.title;
  } catch {
    // sem índice: segue só com o nome da pasta
  }
  dados.prazo = opcoes.prazo?.trim() || null;
  await ensureProjectTree(slug);
  await gravarArquivo(getProjectFilePath(slug), yaml.dump(dados));
  await semearFicha(slug, opcoes);
  return { id: dados.id, title: dados.titulo, slug, createdAt: agora, cliente: dados.cliente };
}
