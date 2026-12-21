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

// Troca cada bloco marcado. Um bloco que ainda não existe entra logo abaixo do título da seção
// correspondente (útil quando o índice veio do modelo do estúdio) ou, sem título, no fim.
const TITULOS: Record<string, RegExp> = {
  briefing: /^##\s.*briefing.*$/im,
  iteracoes: /^##\s.*pr[oó]ximas itera[cç][oõ]es.*$/im,
};
function trocarBlocos(corpo: string, blocos: Record<string, string>) {
  let saida = corpo;
  for (const [nome, conteudo] of Object.entries(blocos)) {
    const re = new RegExp(`<!-- docprepro:${nome} -->[\\s\\S]*?<!-- /docprepro:${nome} -->`);
    if (re.test(saida)) saida = saida.replace(re, () => bloco(nome, conteudo));
    else if (TITULOS[nome]?.test(saida)) saida = saida.replace(TITULOS[nome], (t) => `${t}\n${bloco(nome, conteudo)}\n`);
    else saida = `${saida.trimEnd()}\n\n${bloco(nome, conteudo)}\n`;
  }
  return saida;
}

// YAML lê datas como Date; devolve AAAA-MM-DD para não virar "2027-05-01T00:00:00.000Z" no arquivo.
function datasComoTexto(dados: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(dados).map(([k, v]) => [k, v instanceof Date ? v.toISOString().slice(0, 10) : v]));
}

// frontmatter: campos que a ferramenta mantém; seFaltar: só entram se a nota ainda não tiver (created, start_date).
async function escreverNota(
  arquivo: string,
  frontmatter: Record<string, unknown>,
  seFaltar: Record<string, unknown>,
  corpoNovo: string,
  blocos: Record<string, string>
) {
  let dados: Record<string, unknown> = {};
  let corpo = corpoNovo;
  try {
    const atual = matter(await fs.readFile(arquivo, 'utf-8'));
    dados = datasComoTexto(atual.data);
    corpo = atual.content;
  } catch {
    // ainda não existe: usa o corpo novo
  }
  const final = trocarBlocos(corpo, blocos);
  await gravarArquivo(arquivo, matter.stringify(final, JSON.parse(JSON.stringify({ ...seFaltar, ...dados, ...frontmatter }))));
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
  const numero = slug.match(/^([A-Z]{3}-\d{3})_/)?.[1] ?? slug.match(/^(\d{4})_/)?.[1] ?? slug;
  const pasta = getProjectRoot(slug);
  const pastaDados = getProjectDir(slug);
  const blocos = {
    briefing: briefing(ficha),
    iteracoes: iteracoes(tarefas),
  };
  const comum: Record<string, unknown> = {
    id: numero,
    title: info.title,
    type: 'project',
    tipo_projeto: 'DOC',
    status: STATUS.pre,
    updated: hoje(),
    tags: ['projeto', 'documentario', 'docprepro'],
    trigger_agent: 'predoc',
    pasta_drive: pasta,
  };
  // Só escreve o que a ferramenta sabe: um prazo ou cliente já anotado no índice não é apagado.
  if (ficha.prazoEntrega) comum.due_date = ficha.prazoEntrega;
  if (info.cliente) comum.cliente = info.cliente;

  // 1. Nota index no Drive
  await escreverNota(
    path.join(pasta, PASTA_INDICE, '00_Index_Projeto.md'),
    comum,
    { created: info.createdAt.slice(0, 10), start_date: info.createdAt.slice(0, 10) },
    `# ${numero} ${info.title}

## Briefing
${bloco('briefing', blocos.briefing)}

## Papel do Vini
Direção (ajuste se for outro papel).

## Contexto para agentes
- Dados de pré-produção (fichas, fontes, tratamento, tarefas, grafo) em \`${path.relative(pasta, pastaDados)}\`, mantidos pelo DocPrePro (http://localhost:3000). Não edite os .json à mão.
- IA não é fonte: toda afirmação factual precisa de citação conferida na fonte original.
- Leituras do estúdio: [[Trilha_Documentario_Historico_com_IA]], pack_roteirista, pack_diretor.

## Próximas iterações
${bloco('iteracoes', blocos.iteracoes)}

## Encerramento
Entrega em 5_FINAL, retrospectiva feita, caches apagados, depois \`ARQUIVAR_PROJETO.cmd\`.
`,
    blocos
  );

  // 2. Cartão no cofre
  const cofre = getCofreDir();
  if (!cofre) return;
  await escreverNota(
    path.join(cofre, ...PASTA_CARTOES.split('/'), `${slug}.md`),
    { ...comum, area: 'documentario', project: numero },
    { created: info.createdAt.slice(0, 10) },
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

// Acrescenta o projeto ao registro de projetos do estúdio (AREAS/studio-ops/Registro_de_Projetos.md)
// e avança o "próximo" do tipo. Não faz nada se a linha já existe ou se o cofre não está configurado.
export async function registrarNoEstudio(slug: string, titulo: string, cliente = '') {
  const cofre = getCofreDir();
  if (!cofre) return;
  const codigo = slug.match(/^([A-Z]{3}-\d{3})_/)?.[1];
  if (!codigo) return;
  const arquivo = path.join(cofre, 'AREAS', 'studio-ops', 'Registro_de_Projetos.md');
  const texto = await fs.readFile(arquivo, 'utf-8').catch(() => null);
  if (texto === null) return;
  const linhas = texto.split(/\r?\n/);
  if (linhas.some((l) => new RegExp(`^\\|\\s*${codigo}[\\s_|]`).test(l))) return;
  const [tipo, n] = codigo.split('-');
  const proximo = `${tipo}-${String(Number(n) + 1).padStart(3, '0')}`;
  const nova = `| ${codigo} | ${titulo.replace(/\|/g, '/')} | ${cliente.replace(/\|/g, '/')} | ativo | \`${slug}\` | |`;
  const saida: string[] = [];
  let naTabela = false;
  let inserido = false;
  linhas.forEach((linha, i) => {
    let l = linha;
    if (new RegExp(`^\\|\\s*${tipo}\\s*\\|`).test(l)) {
      const c = l.split('|');
      if (c[c.length - 2].trim() < proximo) c[c.length - 2] = ` ${proximo} `;
      l = c.join('|');
    }
    if (l.startsWith('## Projetos')) naTabela = true;
    saida.push(l);
    if (naTabela && !inserido && l.startsWith('|') && !(linhas[i + 1] ?? '').startsWith('|')) {
      saida.push(nova);
      inserido = true;
    }
  });
  if (!inserido) saida.push(nova);
  await gravarArquivo(arquivo, saida.join('\n'));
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
