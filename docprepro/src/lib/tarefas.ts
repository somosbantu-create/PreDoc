import path from 'path';
import { randomUUID } from 'crypto';
import { comTrava, getProjectDir, readJsonFile, writeJsonFile } from './data-dir';
import { sincronizarEstudioEmSegundoPlano } from './cofre';
import type { TarefaProjeto } from './modelo';

const arquivo = (projeto: string) => path.join(getProjectDir(projeto), 'tarefas.json');

export async function listarTarefas(projeto: string): Promise<TarefaProjeto[]> {
  return readJsonFile<TarefaProjeto[]>(arquivo(projeto), []);
}

export async function criarTarefa(
  projeto: string,
  dados: Partial<TarefaProjeto> & { titulo: string }
): Promise<TarefaProjeto> {
  return comTrava(`tarefas:${projeto}`, async () => {
    const tarefas = await listarTarefas(projeto);
    const nova: TarefaProjeto = {
      id: randomUUID(),
      titulo: dados.titulo.trim(),
      etapa: dados.etapa ?? 'pre',
      responsavel: dados.responsavel ?? null,
      estado: dados.estado ?? 'a_fazer',
      inicio: dados.inicio ?? null,
      prazo: dados.prazo ?? null,
      fichas: dados.fichas ?? [],
      bloqueio: dados.bloqueio ?? null,
      criadoEm: new Date().toISOString(),
    };
    tarefas.push(nova);
    await writeJsonFile(arquivo(projeto), tarefas);
    sincronizarEstudioEmSegundoPlano(projeto);
    return nova;
  });
}

export async function atualizarTarefa(
  projeto: string,
  id: string,
  patch: Partial<TarefaProjeto>
): Promise<TarefaProjeto | null> {
  return comTrava(`tarefas:${projeto}`, async () => {
    const tarefas = await listarTarefas(projeto);
    const i = tarefas.findIndex((t) => t.id === id);
    if (i === -1) return null;
    const { id: _id, criadoEm: _c, ...resto } = patch;
    tarefas[i] = { ...tarefas[i], ...resto };
    await writeJsonFile(arquivo(projeto), tarefas);
    sincronizarEstudioEmSegundoPlano(projeto);
    return tarefas[i];
  });
}

export async function apagarTarefa(projeto: string, id: string): Promise<boolean> {
  return comTrava(`tarefas:${projeto}`, async () => {
    const tarefas = await listarTarefas(projeto);
    const restantes = tarefas.filter((t) => t.id !== id);
    if (restantes.length === tarefas.length) return false;
    await writeJsonFile(arquivo(projeto), restantes);
    sincronizarEstudioEmSegundoPlano(projeto);
    return true;
  });
}

// Lista-modelo da pré-produção de um documentário, para não começar do zero.
export const MODELO_PRE: { titulo: string; de: number; ate: number; quem: string | null }[] = [
  // de/ate: dias a partir do início. quem: null = a pessoa responsável; senão, o assistente.
  { titulo: 'Preencher a ficha do projeto (tema, pergunta, abordagem)', de: 0, ate: 3, quem: null },
  { titulo: 'Levantar fontes iniciais (artigos, vídeos, acervos)', de: 2, ate: 14, quem: null },
  { titulo: 'Rodar o Provocador sobre tema e abordagem', de: 4, ate: 6, quem: 'Provocador' },
  { titulo: 'Rodar o Pesquisador nas perguntas principais', de: 7, ate: 14, quem: 'Pesquisador' },
  { titulo: 'Mapear personagens e fazer os primeiros contatos', de: 7, ate: 25, quem: null },
  { titulo: 'Fazer as pré-entrevistas', de: 20, ate: 40, quem: null },
  { titulo: 'Visitar locações e pedir autorizações', de: 20, ate: 40, quem: null },
  { titulo: 'Escrever o tratamento (logline, sinopse, argumento)', de: 30, ate: 50, quem: null },
  { titulo: 'Checar fatos do argumento com o Checador', de: 35, ate: 45, quem: 'Checador' },
  { titulo: 'Coletar termos de imagem e voz', de: 35, ate: 56, quem: null },
  { titulo: 'Fechar orçamento preliminar e cronograma', de: 40, ate: 52, quem: null },
  { titulo: 'Revisar o projeto para edital ou parceiro', de: 52, ate: 60, quem: null },
];

// O modelo foi pensado para 60 dias. "dias" encolhe ou estica o cronograma na mesma proporção.
export async function criarTarefasModelo(projeto: string, inicio: Date, responsavel: string, dias = 60) {
  const criadas: TarefaProjeto[] = [];
  const fator = Math.max(dias, 10) / 60;
  const dia = (n: number) => new Date(inicio.getTime() + Math.round(n * fator) * 86_400_000).toISOString().slice(0, 10);
  for (const m of MODELO_PRE) {
    criadas.push(
      await criarTarefa(projeto, {
        titulo: m.titulo,
        etapa: 'pre',
        inicio: dia(m.de),
        prazo: dia(m.ate),
        responsavel: m.quem ? { tipo: 'assistente', nome: m.quem } : { tipo: 'pessoa', nome: responsavel },
      })
    );
  }
  return criadas;
}
