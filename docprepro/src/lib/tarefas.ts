import path from 'path';
import { randomUUID } from 'crypto';
import { getProjectDir, readJsonFile, writeJsonFile } from './data-dir';
import type { TarefaProjeto } from './modelo';

const arquivo = (projeto: string) => path.join(getProjectDir(projeto), 'tarefas.json');

export async function listarTarefas(projeto: string): Promise<TarefaProjeto[]> {
  return readJsonFile<TarefaProjeto[]>(arquivo(projeto), []);
}

export async function criarTarefa(
  projeto: string,
  dados: Partial<TarefaProjeto> & { titulo: string }
): Promise<TarefaProjeto> {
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
  return nova;
}

export async function atualizarTarefa(
  projeto: string,
  id: string,
  patch: Partial<TarefaProjeto>
): Promise<TarefaProjeto | null> {
  const tarefas = await listarTarefas(projeto);
  const i = tarefas.findIndex((t) => t.id === id);
  if (i === -1) return null;
  const { id: _id, criadoEm: _c, ...resto } = patch;
  tarefas[i] = { ...tarefas[i], ...resto };
  await writeJsonFile(arquivo(projeto), tarefas);
  return tarefas[i];
}
