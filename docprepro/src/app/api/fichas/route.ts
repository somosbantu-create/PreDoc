import { NextResponse } from 'next/server';
import { apagarFicha, atualizarFicha, criarFicha, listarFichas } from '@/lib/fichas';

const TIPOS = ['pessoa', 'locacao'] as const;
type Tipo = (typeof TIPOS)[number];
const tipoValido = (t: unknown): t is Tipo => TIPOS.includes(t as Tipo);

function erro(e: unknown, status = 500) {
  return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status });
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projeto = searchParams.get('project');
    const tipo = searchParams.get('tipo');
    if (!projeto || !tipoValido(tipo)) return erro('project e tipo (pessoa|locacao) são obrigatórios', 400);
    return NextResponse.json({ success: true, fichas: await listarFichas(projeto, tipo) });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(req: Request) {
  try {
    const { project, tipo, ...dados } = await req.json();
    if (!project || !tipoValido(tipo) || !dados.titulo?.trim()) return erro('project, tipo e titulo são obrigatórios', 400);
    return NextResponse.json({ success: true, ficha: await criarFicha(project, tipo, dados) });
  } catch (e) {
    return erro(e);
  }
}

export async function PATCH(req: Request) {
  try {
    const { project, tipo, id, ...patch } = await req.json();
    if (!project || !tipoValido(tipo) || !id) return erro('project, tipo e id são obrigatórios', 400);
    const ficha = await atualizarFicha(project, tipo, id, patch);
    if (!ficha) return erro('Ficha não encontrada', 404);
    return NextResponse.json({ success: true, ficha });
  } catch (e) {
    return erro(e);
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projeto = searchParams.get('project');
    const tipo = searchParams.get('tipo');
    const id = searchParams.get('id');
    if (!projeto || !tipoValido(tipo) || !id) return erro('project, tipo e id são obrigatórios', 400);
    const ok = await apagarFicha(projeto, tipo, id);
    return ok ? NextResponse.json({ success: true }) : erro('Ficha não encontrada', 404);
  } catch (e) {
    return erro(e);
  }
}
