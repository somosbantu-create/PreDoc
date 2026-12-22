import fs from 'fs/promises';
import path from 'path';
import matter from 'gray-matter';
import { getProjectDir, gravarArquivo } from './data-dir';
import { orientacaoDoEstudio } from './cofre';
import { buscarFontes } from './busca';
import { gerarTexto } from './motores';
import { verificarCitacoes } from './citacoes';
import { fichaComoTexto, lerFichaProjeto } from './projeto-ficha';
import { lerSecoes, SECOES_ESCRITAS } from './tratamento';
import { listarFichas } from './fichas';
import { criarTarefa } from './tarefas';
import { ROTULO_ESTADO, type Pessoa } from './modelo';

// Três assistentes estreitos da pré-produção. Cada execução:
//  1. lê a ficha do projeto e o que precisa;
//  2. roda no motor definido em motores.yaml (local quando há dado sensível);
//  3. tem as citações conferidas por código;
//  4. vira um registro em assistentes/ e uma tarefa "em revisão" no quadro.

export type TipoAssistente = 'pesquisador' | 'checador' | 'provocador';

export const ASSISTENTES: Record<TipoAssistente, { nome: string; pede: string; faz: string }> = {
  pesquisador: {
    nome: 'Pesquisador',
    pede: 'Uma pergunta de pesquisa',
    faz: 'Responde só com as fontes do projeto, cita trechos literais e aponta lacunas e próximas buscas.',
  },
  checador: {
    nome: 'Checador',
    pede: 'Uma afirmação para checar',
    faz: 'Diz se as fontes sustentam, contradizem ou não tratam da afirmação, sempre com trecho conferido.',
  },
  provocador: {
    nome: 'Provocador',
    pede: 'Um ponto para provocar (opcional)',
    faz: 'Questiona tema, pergunta e abordagem: premissas, o outro lado, quem falta, riscos éticos e forma.',
  },
};

export type Execucao = {
  id: string;
  tipo: TipoAssistente;
  entrada: string;
  saida: string;
  veredito: string | null;
  motor: string;
  verificacao: ReturnType<typeof verificarCitacoes> | null;
  fontes: { titulo: string; url: string | null }[];
  tarefaId: string | null;
  criadoEm: string;
};

const dir = (projeto: string) => path.join(getProjectDir(projeto), 'assistentes');

async function salvar(projeto: string, ex: Execucao) {
  await fs.mkdir(dir(projeto), { recursive: true });
  const { saida, ...meta } = ex;
  await gravarArquivo(path.join(dir(projeto), `${ex.id}.md`), matter.stringify(saida, JSON.parse(JSON.stringify(meta))));
}

export async function listarExecucoes(projeto: string): Promise<Execucao[]> {
  const nomes = (await fs.readdir(dir(projeto)).catch(() => [] as string[])).filter((n) => n.endsWith('.md'));
  const lidas = await Promise.all(
    nomes.map(async (n) => {
      const p = matter(await fs.readFile(path.join(dir(projeto), n), 'utf-8'));
      return { ...(p.data as Omit<Execucao, 'saida'>), saida: p.content.trim() } as Execucao;
    })
  );
  return lidas.sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : -1));
}

export async function apagarExecucao(projeto: string, id: string) {
  if (!/^[\w-]+$/.test(id)) return false;
  await fs.unlink(path.join(dir(projeto), `${id}.md`)).catch(() => null);
  return true;
}

function blocoFontes(fontes: { titulo: string; texto: string }[]) {
  return fontes.map((f, i) => `[Fonte ${i + 1}] ${f.titulo}\n${f.texto}`).join('\n\n---\n\n');
}

type FonteUsada = { titulo: string; texto: string; url: string | null };
export type Preparo = { tipo: TipoAssistente; entrada: string; prompt: string; fontes: FonteUsada[]; sensivel: boolean };

// Roda um assistente inteiro pelo motor configurado (API, nuvem ou local).
export async function executarAssistente(projeto: string, tipo: TipoAssistente, entrada: string): Promise<Execucao> {
  const preparo = await prepararAssistente(projeto, tipo, entrada);
  const { texto, motor } = await gerarTexto(tipo, preparo.prompt, { sensivel: preparo.sensivel });
  return registrarResultado(projeto, preparo, texto, motor);
}

// Parte 1: monta o pedido (ficha, fontes buscadas, tratamento). Também usada quando o motor é
// uma conversa do Claude Code: o agente lê o prompt, responde, e devolve pelo registrarResultado.
export async function prepararAssistente(projeto: string, tipo: TipoAssistente, entrada: string): Promise<Preparo> {
  const ficha = await lerFichaProjeto(projeto);
  const contextoProjeto = fichaComoTexto(ficha);
  let prompt = '';
  let fontes: FonteUsada[] = [];
  let sensivel = false;

  if (tipo === 'pesquisador' || tipo === 'checador') {
    if (!entrada.trim()) throw new Error(tipo === 'pesquisador' ? 'Escreva a pergunta.' : 'Escreva a afirmação.');
    const achados = await buscarFontes(projeto, entrada, 4);
    if (!achados.length) throw new Error('Nenhuma fonte do projeto fala disso. Tente outras palavras ou colete mais fontes em Fontes.');
    fontes = achados.map(({ doc, trecho }) => ({ titulo: doc.title, texto: trecho, url: doc.source_url ?? null }));
    sensivel = achados.some(({ doc }) => doc.metadata?.sensivel === true);

    prompt =
      tipo === 'pesquisador'
        ? `Você é o Pesquisador de um documentário brasileiro em pré-produção.
PROJETO:
${contextoProjeto}

Responda à PERGUNTA usando só as FONTES. Cada informação leva a citação no formato [Fonte N: "trecho copiado literalmente da fonte"]. Não invente fontes, trechos, nomes, datas ou números.
Depois da resposta, escreva:
LACUNAS: o que as fontes não respondem (em tópicos).
PRÓXIMAS BUSCAS: 3 a 5 buscas ou acervos para procurar, em tópicos.

FONTES:
${blocoFontes(fontes)}

PERGUNTA: ${entrada}

RESPOSTA:`
        : `Você é o Checador de fatos de um documentário brasileiro.
Verifique a AFIRMAÇÃO usando só as FONTES.
Primeira linha, exatamente uma destas: VEREDITO: SUSTENTADA | VEREDITO: CONTRADITA | VEREDITO: SEM BASE
Depois, explique em até 120 palavras, citando no formato [Fonte N: "trecho copiado literalmente da fonte"]. Se as fontes não falam do assunto, o veredito é SEM BASE.

FONTES:
${blocoFontes(fontes)}

AFIRMAÇÃO: ${entrada}

VEREDITO:`;
  } else {
    sensivel = true; // lê pessoas e tratamento
    const [{ secoes }, pessoas, orientacao] = await Promise.all([
      lerSecoes(projeto),
      listarFichas(projeto, 'pessoa') as Promise<Pessoa[]>,
      orientacaoDoEstudio(),
    ]);
    const tratamento = SECOES_ESCRITAS.filter((s) => secoes[s.id])
      .map((s) => `${s.titulo}: ${secoes[s.id].slice(0, 800)}`)
      .join('\n');
    const gente = pessoas.map((p) => `- ${p.titulo} (${p.papel || 'papel a definir'}; ${ROTULO_ESTADO[p.estadoAcesso]})`).join('\n');
    prompt = `Você é o Provocador de um documentário brasileiro em pré-produção. Seu papel é fazer perguntas difíceis, com respeito, para fortalecer o filme. Não dê respostas nem elogios.
PROJETO:
${contextoProjeto}

TRATAMENTO ATÉ AGORA:
${tratamento || '(vazio)'}

PESSOAS MAPEADAS:
${gente || '(nenhuma)'}
${orientacao ? `\nORIENTAÇÃO DO ESTÚDIO (use como lente, sem citar):\n${orientacao}\n` : ''}
${entrada.trim() ? `PONTO PEDIDO: ${entrada}\n` : ''}Escreva 6 provocações, uma por tópico, cada uma com uma pergunta e uma frase dizendo por que importa:
1. Premissa: o que o filme dá como certo?
2. O outro lado: quem discordaria e por quê?
3. Quem falta: que vozes ou lugares não estão no mapa?
4. Ética: que risco o filme traz para as pessoas filmadas?
5. Forma: por que isto é um filme e não um texto? O que só a imagem e o som mostram?
6. Público: o que o público já sabe e o que o filme acrescenta?`;
  }

  return { tipo, entrada, prompt, fontes, sensivel };
}

// Parte 2: confere as citações por código, decide o veredito, grava e abre a tarefa de revisão.
export async function registrarResultado(projeto: string, preparo: Preparo, texto: string, motor: string): Promise<Execucao> {
  const { tipo, entrada, fontes } = preparo;
  const saida = texto.trim();
  const verificacao = tipo === 'provocador' ? null : verificarCitacoes(saida, fontes);

  let veredito: string | null = null;
  if (tipo === 'checador') {
    const m = saida.match(/(SUSTENTADA|CONTRADITA|SEM BASE)/i);
    veredito = m ? m[1].toUpperCase() : 'SEM BASE';
    // O código tem a última palavra: sem citação conferida, não há veredito positivo ou negativo.
    if (veredito !== 'SEM BASE' && !verificacao?.confiavel) veredito = 'NÃO CONFERIDO';
    // Um trecho real pode não sustentar o que se afirma. Datas e números da afirmação
    // precisam aparecer nos trechos conferidos para a afirmação contar como sustentada.
    if (veredito === 'SUSTENTADA') {
      const trechos = (verificacao?.citacoes ?? []).filter((c) => c.trechoConfere).map((c) => c.trecho ?? '').join(' ');
      const numeros = entrada.match(/\d+/g) ?? [];
      if (numeros.some((n) => !trechos.includes(n))) veredito = 'NÃO CONFERIDO';
    }
  }

  const criadoEm = new Date().toISOString();
  const id = `${criadoEm.replace(/[:.]/g, '-')}--${tipo}`;
  const resumo = entrada.trim() ? entrada.trim().slice(0, 70) : 'tema e abordagem';
  const tarefa = await criarTarefa(projeto, {
    titulo: `${ASSISTENTES[tipo].nome}: ${resumo}`,
    etapa: 'pre',
    estado: 'revisao', // nada do assistente vale sem uma pessoa revisar
    responsavel: { tipo: 'assistente', nome: ASSISTENTES[tipo].nome },
    inicio: criadoEm.slice(0, 10),
    prazo: criadoEm.slice(0, 10),
  });

  const ex: Execucao = {
    id,
    tipo,
    entrada,
    saida,
    veredito,
    motor,
    verificacao,
    fontes: fontes.map((f) => ({ titulo: f.titulo, url: f.url })),
    tarefaId: tarefa.id,
    criadoEm,
  };
  await salvar(projeto, ex);
  return ex;
}

export async function montarDossie(projeto: string, titulo: string): Promise<string> {
  const execs = (await listarExecucoes(projeto)).reverse();
  const linhas = [`# Dossiê de pesquisa: ${titulo}`, '', `Gerado em ${new Date().toISOString().slice(0, 10)}.`, ''];
  for (const tipo of ['pesquisador', 'checador', 'provocador'] as TipoAssistente[]) {
    const deste = execs.filter((e) => e.tipo === tipo);
    if (!deste.length) continue;
    linhas.push(`## ${tipo === 'pesquisador' ? 'Perguntas de pesquisa' : tipo === 'checador' ? 'Checagem de fatos' : 'Provocações'}`, '');
    for (const e of deste) {
      linhas.push(`### ${e.entrada || 'Tema e abordagem'}`, '');
      if (e.veredito) linhas.push(`**Veredito:** ${e.veredito}`, '');
      if (e.verificacao) {
        const v = e.verificacao;
        linhas.push(
          `_Citações: ${v.citacoes.length}; com problema: ${v.problemas}; sem trecho: ${v.semTrecho}. ${v.confiavel ? 'Conferidas.' : 'Revisar antes de usar.'}_`,
          ''
        );
      }
      linhas.push(e.saida, '');
      if (e.fontes.length) {
        linhas.push('Fontes consultadas:', ...e.fontes.map((f, i) => `${i + 1}. ${f.titulo}${f.url ? ` (${f.url})` : ''}`), '');
      }
      linhas.push(`_${ASSISTENTES[e.tipo].nome}, ${e.criadoEm.slice(0, 16).replace('T', ' ')}, motor ${e.motor}._`, '');
    }
  }
  return linhas.join('\n');
}
