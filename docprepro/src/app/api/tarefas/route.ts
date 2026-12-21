import { NextResponse } from 'next/server';
import { apagarTarefa, atualizarTarefa, criarTarefa, criarTarefasModelo, listarTarefas } from '@/lib/tarefas';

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
    const { project, modelo, responsavel: quem, ...dados } = await req.json();
    if (project && modelo === 'pre') {
      const inicio = dados.inicio ? new Date(dados.inicio) : new Date();
      return NextResponse.json({ success: true, tarefas: await criarTarefasModelo(project, inicio, quem?.nome || 'Vini') });
    }
    if (project) dados.responsavel = quem;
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

export async function DELETE(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const projeto = sp.get('project');
    const id = sp.get('id');
    if (!projeto || !id) return erro('project e id são obrigatórios', 400);
    return (await apagarTarefa(projeto, id)) ? NextResponse.json({ success: true }) : erro('Tarefa não encontrada', 404);
  } catch (e) {
    return erro(e);
  }
}
