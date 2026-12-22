import fs from 'fs/promises';
import path from 'path';
import matter from 'gray-matter';
import { getProjectDir, gravarArquivo } from './data-dir';
import { listarFichas } from './fichas';
import { listDocuments } from './documents';
import { listarTarefas } from './tarefas';
import { getProject } from './projects';
import { fichaComoTexto, lerFichaProjeto, MODOS_DOCUMENTAIS } from './projeto-ficha';
import { buscarFontes } from './busca';
import { ROTULO_ESTADO, type Locacao, type Pessoa } from './modelo';

// O tratamento é um documento vivo: as seções escritas à mão ficam em
// tratamento.md; as seções de personagens, locações, referências e cronograma
// são montadas das fichas e tarefas toda vez que o documento é aberto.

export const SECOES_ESCRITAS = [
  { id: 'logline', titulo: 'Logline', dica: 'Uma ou duas frases: quem, o quê, o que está em jogo.' },
  { id: 'sinopse', titulo: 'Sinopse', dica: 'Um parágrafo sobre o filme como o espectador vai vê-lo.' },
  { id: 'argumento', titulo: 'Argumento', dica: 'A história em situações, lugares e personagens, na ordem provável.' },
  { id: 'abordagem', titulo: 'Proposta de direção', dica: 'Modo documental, linguagem, som, imagem e postura diante das pessoas filmadas.' },
  { id: 'justificativa', titulo: 'Justificativa', dica: 'Por que este filme, por que agora, para quem.' },
  { id: 'orcamento', titulo: 'Orçamento preliminar', dica: 'Grandes rubricas e total estimado.' },
] as const;

export type IdSecao = (typeof SECOES_ESCRITAS)[number]['id'];
export type Secoes = Record<IdSecao, string>;

const arquivo = (projeto: string) => path.join(getProjectDir(projeto), 'tratamento.md');
const historico = (projeto: string) => path.join(getProjectDir(projeto), 'tratamento-historico');

function vazio(): Secoes {
  return Object.fromEntries(SECOES_ESCRITAS.map((s) => [s.id, ''])) as Secoes;
}

export async function lerSecoes(projeto: string): Promise<{ secoes: Secoes; atualizadoEm: string | null }> {
  try {
    const parsed = matter(await fs.readFile(arquivo(projeto), 'utf-8'));
    const secoes = vazio();
    // Cada seção é um "## Título" no corpo do arquivo.
    const partes = parsed.content.split(/^## /m).slice(1);
    for (const parte of partes) {
      const [cabeca, ...resto] = parte.split('\n');
      const def = SECOES_ESCRITAS.find((s) => s.titulo === cabeca.trim());
      if (def) secoes[def.id] = resto.join('\n').trim();
    }
    return { secoes, atualizadoEm: (parsed.data.atualizadoEm as string) ?? null };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { secoes: vazio(), atualizadoEm: null };
    throw e;
  }
}

export async function salvarSecoes(projeto: string, novas: Partial<Secoes>) {
  const { secoes } = await lerSecoes(projeto);
  const juntas = { ...secoes, ...novas };
  const atualizadoEm = new Date().toISOString();
  const corpo = SECOES_ESCRITAS.map((s) => `## ${s.titulo}\n\n${juntas[s.id] ?? ''}`).join('\n\n');
  const texto = matter.stringify(corpo, { atualizadoEm });
  await fs.mkdir(historico(projeto), { recursive: true });
  // Cada gravação guarda uma versão, para comparar como a história mudou.
  await gravarArquivo(path.join(historico(projeto), `${atualizadoEm.replace(/[:.]/g, '-')}.md`), texto);
  await gravarArquivo(arquivo(projeto), texto);
  return { secoes: juntas, atualizadoEm };
}

export async function montarTratamento(projeto: string): Promise<string> {
  const [{ secoes, atualizadoEm }, pessoas, locacoes, fontes, tarefas, info, ficha] = await Promise.all([
    lerSecoes(projeto),
    listarFichas(projeto, 'pessoa') as Promise<Pessoa[]>,
    listarFichas(projeto, 'locacao') as Promise<Locacao[]>,
    listDocuments(projeto),
    listarTarefas(projeto),
    getProject(projeto),
    lerFichaProjeto(projeto),
  ]);

  const titulo = info?.title ?? projeto;
  const linhas: string[] = [`# ${titulo}`, '', `Tratamento, versão de ${(atualizadoEm ?? new Date().toISOString()).slice(0, 10)}`, ''];
  const escrita = (id: IdSecao) => {
    const def = SECOES_ESCRITAS.find((s) => s.id === id)!;
    linhas.push(`## ${def.titulo}`, '', secoes[id] || '_(a escrever)_', '');
  };

  const tecnica = [
    ['Tema', ficha.tema],
    ['Formato', [ficha.formato, ficha.duracao].filter(Boolean).join(', ')],
    ['Modo documental', ficha.modos.map((m) => MODOS_DOCUMENTAIS.find((x) => x.id === m)?.nome ?? m).join(', ')],
    ['Público', ficha.publico],
    ['Entrega prevista', ficha.prazoEntrega ?? ''],
    ['Equipe', ficha.equipe],
  ].filter(([, v]) => v);
  if (tecnica.length) {
    linhas.push('## Ficha técnica', '', ...tecnica.map(([k, v]) => `- **${k}:** ${v}`), '');
  }
  if (ficha.pergunta) linhas.push('## Pergunta do filme', '', ficha.pergunta, '');

  escrita('logline');
  escrita('sinopse');
  escrita('argumento');

  linhas.push('## Personagens', '');
  const ativas = pessoas.filter((p) => p.estadoAcesso !== 'recusou');
  if (!ativas.length) linhas.push('_(nenhuma pessoa cadastrada)_');
  for (const p of ativas) {
    const resumo = p.notas.split('\n').find((l) => l.trim()) ?? '';
    linhas.push(`- **${p.titulo}**${p.papel ? `, ${p.papel}` : ''}. ${resumo} _(acesso: ${ROTULO_ESTADO[p.estadoAcesso]})_`);
  }
  linhas.push('');

  linhas.push('## Locações', '');
  const locs = locacoes.filter((l) => l.estadoAcesso !== 'recusou');
  if (!locs.length) linhas.push('_(nenhuma locação cadastrada)_');
  for (const l of locs) {
    linhas.push(`- **${l.titulo}**${l.endereco ? ` (${l.endereco})` : ''}. _Acesso: ${ROTULO_ESTADO[l.estadoAcesso]}_`);
  }
  linhas.push('');

  escrita('abordagem');
  escrita('justificativa');

  linhas.push('## Cronograma', '');
  const comData = tarefas.filter((t) => t.prazo).sort((a, b) => (a.prazo! < b.prazo! ? -1 : 1));
  if (!comData.length) linhas.push('_(nenhuma tarefa com prazo)_');
  for (const t of comData) linhas.push(`- ${t.prazo}: ${t.titulo} (${t.etapa})`);
  linhas.push('');

  escrita('orcamento');

  linhas.push('## Referências', '');
  if (!fontes.length) linhas.push('_(nenhuma fonte coletada)_');
  for (const f of fontes) {
    linhas.push(`- ${f.title}.${f.source_url ? ` Disponível em: ${f.source_url}.` : ''} Acesso em: ${f.createdAt.slice(0, 10)}.`);
  }
  linhas.push('');

  return linhas.join('\n');
}

// Monta o contexto de fichas que o modelo recebe para rascunhar uma seção.
// Contexto do rascunho de uma seção: a ficha do projeto e os trechos das fontes que mais têm a ver
// com a seção (busca por trechos), não o começo das primeiras fontes.
export async function contextoParaRascunho(projeto: string, assunto: string) {
  const [pessoas, locacoes, { secoes }, ficha] = await Promise.all([
    listarFichas(projeto, 'pessoa') as Promise<Pessoa[]>,
    listarFichas(projeto, 'locacao') as Promise<Locacao[]>,
    lerSecoes(projeto),
    lerFichaProjeto(projeto),
  ]);
  const projetoTxt = fichaComoTexto(ficha);
  const achados = await buscarFontes(projeto, `${assunto}\n${projetoTxt}`.slice(0, 1500), 6, 2).catch(() => []);
  const fontesCitaveis = achados.map((a) => ({ titulo: a.doc.title, texto: a.trecho }));
  return { pessoas, locacoes, fontesCitaveis, secoes, projetoTxt };
}
