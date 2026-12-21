import fs from 'fs/promises';
import path from 'path';
import matter from 'gray-matter';
import { getProjectDir, getProjectRoot, gravarArquivo, PASTA_INDICE } from './data-dir';
import { lerFichaProjeto, type FichaProjeto } from './projeto-ficha';
import { getProject } from './projects';
import { listarTarefas } from './tarefas';
import type { TarefaProjeto } from './modelo';

// Ligação com o estúdio (cofre em C:\estudio, projetos no Drive), seguindo o schema v2.2 do cofre.
//
// 1. 0_DOC/00_Index_Projeto.md, no Drive: a nota index que o manifesto do estúdio pede.
// 2. Um cartão no cofre (por padrão AREAS/documentarios/), para o painel do Obsidian enxergar o projeto.
//
// A ferramenta só reescreve o que está entre marcadores <!-- docprepro:X --> e <!-- /docprepro:X -->
// e alguns campos do frontmatter. O resto do arquivo é do Vini e dos outros agentes.

export function getCofreDir(): string | null {
  return process.env.DOCPREPRO_VAULT_DIR || null;
}
const PASTA_CARTOES = process.env.DOCPREPRO_VAULT_CARTOES || 'AREAS/documentarios';

const hoje = () => new Date().toISOString().slice(0, 10);

function bloco(nome: string, conteudo: string) {
  return `<!-- docprepro:${nome} -->\n${conteudo.trim()}\n<!-- /docprepro:${nome} -->`;
}

// Troca cada bloco marcado; um bloco que não existe no arquivo é acrescentado no fim.
function trocarBlocos(corpo: string, blocos: Record<string, string>) {
  let saida = corpo;
  for (const [nome, conteudo] of Object.entries(blocos)) {
    const re = new RegExp(`<!-- docprepro:${nome} -->[\\s\\S]*?<!-- /docprepro:${nome} -->`);
    saida = re.test(saida) ? saida.replace(re, () => bloco(nome, conteudo)) : `${saida.trimEnd()}\n\n${bloco(nome, conteudo)}\n`;
  }
  return saida;
}

async function escreverNota(arquivo: string, frontmatter: Record<string, unknown>, corpoNovo: string, blocos: Record<string, string>) {
  let dados: Record<string, unknown> = {};
  let corpo = corpoNovo;
  try {
    const atual = matter(await fs.readFile(arquivo, 'utf-8'));
    dados = atual.data;
    corpo = atual.content;
  } catch {
    // ainda não existe: usa o corpo novo
  }
  const final = trocarBlocos(corpo, blocos);
  await gravarArquivo(arquivo, matter.stringify(final, JSON.parse(JSON.stringify({ ...dados, ...frontmatter }))));
}

const STATUS: Record<string, string> = { pre: 'in_progress' };

function briefing(f: FichaProjeto) {
  const l = (rotulo: string, v: string | null | undefined) => `- ${rotulo}: ${v || 'a definir'}`;
  return [
    l('Tema', f.tema),
    l('Pergunta do filme', f.pergunta),
    l('Abordagem', f.abordagem),
    l('Modos (Nichols)', f.modos?.join(', ')),
    l('Público', f.publico),
    l('Formato', [f.formato, f.duracao].filter(Boolean).join(', ')),
    l('Entrega', f.prazoEntrega),
  ].join('\n');
}

function iteracoes(tarefas: TarefaProjeto[]) {
  const abertas = tarefas
    .filter((t) => t.estado !== 'feito')
    .sort((a, b) => (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999'))
    .slice(0, 12);
  if (!abertas.length) return '- [ ] Montar o cronograma na ferramenta (Tarefas)';
  return abertas.map((t) => `- [ ] ${t.titulo}${t.prazo ? ` (até ${t.prazo})` : ''}${t.estado === 'bloqueada' ? ' [bloqueada]' : ''}`).join('\n');
}

export async function sincronizarEstudio(slug: string) {
  const info = await getProject(slug);
  if (!info) return;
  const [ficha, tarefas] = await Promise.all([lerFichaProjeto(slug), listarTarefas(slug)]);
  const numero = slug.match(/^(\d{4})_/)?.[1] ?? slug;
  const pasta = getProjectRoot(slug);
  const pastaDados = getProjectDir(slug);
  const blocos = {
    briefing: briefing(ficha),
    iteracoes: iteracoes(tarefas),
  };
  const comum = {
    id: numero,
    title: info.title,
    type: 'project',
    status: STATUS.pre,
    updated: hoje(),
    due_date: ficha.prazoEntrega || null,
    tags: ['documentario', 'docprepro'],
    trigger_agent: 'predoc',
  };

  // 1. Nota index no Drive
  await escreverNota(
    path.join(pasta, PASTA_INDICE, '00_Index_Projeto.md'),
    { ...comum, created: info.createdAt.slice(0, 10) },
    `# ${info.title}

## 📝 Briefing
${bloco('briefing', blocos.briefing)}

## 🤖 Contexto da IA
- Os dados de pré-produção (fichas, fontes, tratamento, tarefas, grafo) ficam em \`${path.relative(pasta, pastaDados)}\` e são mantidos pelo DocPrePro (http://localhost:3000).
- IA não é fonte: toda afirmação factual precisa de citação conferida na fonte original.
- Leituras do estúdio: [[Trilha_Documentario_Historico_com_IA]], pack_roteirista, pack_diretor.

## 📋 Próximas Iterações
${bloco('iteracoes', blocos.iteracoes)}
`,
    blocos
  );

  // 2. Cartão no cofre
  const cofre = getCofreDir();
  if (!cofre) return;
  await escreverNota(
    path.join(cofre, ...PASTA_CARTOES.split('/'), `${slug}.md`),
    { ...comum, created: info.createdAt.slice(0, 10), area: 'documentario', project: numero, pasta_drive: pasta },
    `# ${info.title}

Cartão do documentário ${numero}. O projeto mora no Drive: \`${pasta}\`. Escreva aqui o que quiser; a ferramenta só atualiza os blocos marcados.

## Briefing
${bloco('briefing', blocos.briefing)}

## Próximas iterações
${bloco('iteracoes', blocos.iteracoes)}
`,
    blocos
  );
}

// Uma falha no estúdio nunca impede salvar na ferramenta.
export function sincronizarEstudioEmSegundoPlano(slug: string) {
  sincronizarEstudio(slug).catch((e) => console.error('Estúdio:', e));
}

// Orientação do estúdio para os assistentes: notas do cofre listadas em DOCPREPRO_CONHECIMENTO.
export async function orientacaoDoEstudio(limite = 1800): Promise<string> {
  const cofre = getCofreDir();
  if (!cofre) return '';
  const notas = (process.env.DOCPREPRO_CONHECIMENTO ?? 'AREAS/desenvolvimento/trilhas/Trilha_Documentario_Historico_com_IA.md')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const partes: string[] = [];
  for (const n of notas) {
    try {
      const { content } = matter(await fs.readFile(path.join(cofre, ...n.split('/')), 'utf-8'));
      partes.push(content.replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1').trim());
    } catch {
      // nota não encontrada: segue sem ela
    }
  }
  return partes.join('\n\n').slice(0, limite);
}
