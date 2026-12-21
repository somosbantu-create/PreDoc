import { NextResponse } from 'next/server';
import { atualizarTarefa, criarTarefa, listarTarefas } from '@/lib/tarefas';

function erro(e: unknown, status = 500) {
  return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status });
}

export async function GET(req: Request) {
  try {
    const projeto = new URL(req.url).searchParams.get('project');
    if (!projeto) return erro('project é obrigatório', 400);
    return NextResponse.json({ success: true, tarefas: await listarTarefas(projeto) });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(req: Request) {
  try {
    const { project, ...dados } = await req.json();
    if (!project || !dados.titulo?.trim()) return erro('project e titulo são obrigatórios', 400);
    return NextResponse.json({ success: true, tarefa: await criarTarefa(project, dados) });
  } catch (e) {
    return erro(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const { project, id, ...patch } = await req.json();
    if (!project || !id) return erro('project e id são obrigatórios', 400);
    const tarefa = await atualizarTarefa(project, id, patch);
    return tarefa ? NextResponse.json({ success: true, tarefa }) : erro('Tarefa não encontrada', 404);
  } catch (e) {
    return erro(e);
  }
}
