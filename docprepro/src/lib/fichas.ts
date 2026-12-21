import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import matter from 'gray-matter';
import { getProjectDir, gravarArquivo } from './data-dir';
import { slugify } from './slugify';
import type { FichaEditavel, Locacao, Pessoa } from './modelo';

type TipoEditavel = FichaEditavel['tipo'];

const PASTA: Record<TipoEditavel, string> = { pessoa: 'pessoas', locacao: 'locacoes' };

function dirDe(projeto: string, tipo: TipoEditavel) {
  return path.join(getProjectDir(projeto), 'fichas', PASTA[tipo]);
}

function nomeArquivo(f: Pick<FichaEditavel, 'id' | 'titulo'>) {
  return `${f.id}--${slugify(f.titulo).slice(0, 60)}.md`;
}

async function lerArquivo(arquivo: string): Promise<FichaEditavel> {
  const parsed = matter(await fs.readFile(arquivo, 'utf-8'));
  return { ...(parsed.data as Omit<FichaEditavel, 'notas'>), notas: parsed.content.trim() } as FichaEditavel;
}

async function arquivoDe(projeto: string, tipo: TipoEditavel, id: string): Promise<string | null> {
  const dir = dirDe(projeto, tipo);
  const nomes = await fs.readdir(dir).catch(() => [] as string[]);
  const nome = nomes.find((n) => n.startsWith(`${id}--`));
  return nome ? path.join(dir, nome) : null;
}

async function gravar(projeto: string, ficha: FichaEditavel) {
  const dir = dirDe(projeto, ficha.tipo);
  await fs.mkdir(dir, { recursive: true });
  const antigo = await arquivoDe(projeto, ficha.tipo, ficha.id);
  const { notas, ...frontmatter } = ficha;
  const novo = path.join(dir, nomeArquivo(ficha));
  await gravarArquivo(novo, matter.stringify(notas || '', frontmatter));
  if (antigo && antigo !== novo) await fs.unlink(antigo);
}

export async function listarFichas(projeto: string, tipo: TipoEditavel): Promise<FichaEditavel[]> {
  const dir = dirDe(projeto, tipo);
  const nomes = (await fs.readdir(dir).catch(() => [] as string[])).filter((n) => n.endsWith('.md'));
  const fichas = await Promise.all(nomes.map((n) => lerArquivo(path.join(dir, n))));
  return fichas.sort((a, b) => a.titulo.localeCompare(b.titulo));
}

export async function criarFicha(
  projeto: string,
  tipo: TipoEditavel,
  dados: Partial<FichaEditavel> & { titulo: string }
): Promise<FichaEditavel> {
  const agora = new Date().toISOString();
  const base = {
    id: randomUUID(),
    titulo: dados.titulo.trim(),
    notas: dados.notas ?? '',
    criadoEm: agora,
    atualizadoEm: agora,
  };
  const d = dados as {
    papel?: string;
    contato?: string;
    estadoAcesso?: string;
    termoImagemVoz?: Pessoa['termoImagemVoz'];
    endereco?: string;
    responsavel?: string;
  };
  const ficha: FichaEditavel =
    tipo === 'pessoa'
      ? {
          ...base,
          tipo: 'pessoa',
          sensivel: dados.sensivel ?? true, // dados de pessoas ficam na máquina por padrão
          papel: d.papel ?? '',
          contato: d.contato ?? '',
          estadoAcesso: (d.estadoAcesso as Pessoa['estadoAcesso']) ?? 'a_contatar',
          termoImagemVoz: d.termoImagemVoz ?? { assinado: false, data: null },
        }
      : {
          ...base,
          tipo: 'locacao',
          sensivel: dados.sensivel ?? false,
          endereco: d.endereco ?? '',
          responsavel: d.responsavel ?? '',
          estadoAcesso: (d.estadoAcesso as Locacao['estadoAcesso']) ?? 'a_verificar',
        };
  await gravar(projeto, ficha);
  return ficha;
}

export async function atualizarFicha(
  projeto: string,
  tipo: TipoEditavel,
  id: string,
  patch: Partial<FichaEditavel>
): Promise<FichaEditavel | null> {
  const arquivo = await arquivoDe(projeto, tipo, id);
  if (!arquivo) return null;
  const atual = await lerArquivo(arquivo);
  const { id: _i, tipo: _t, criadoEm: _c, ...resto } = patch;
  const nova = { ...atual, ...resto, atualizadoEm: new Date().toISOString() } as FichaEditavel;
  await gravar(projeto, nova);
  return nova;
}

export async function apagarFicha(projeto: string, tipo: TipoEditavel, id: string): Promise<boolean> {
  const arquivo = await arquivoDe(projeto, tipo, id);
  if (!arquivo) return false;
  await fs.unlink(arquivo);
  return true;
}
