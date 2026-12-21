import { NextResponse } from 'next/server';
import { createEdge, deleteEdge, listEdges } from '@/lib/graph';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const project = searchParams.get('project');
    if (!project) return NextResponse.json({ error: 'project is required' }, { status: 400 });

    const edges = await listEdges(project);
    return NextResponse.json({ success: true, edges });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { project, ...edge } = await req.json();
    if (!project) return NextResponse.json({ error: 'project is required' }, { status: 400 });
    if (!edge.source_id || !edge.target_id) {
      return NextResponse.json({ error: 'source_id and target_id are required' }, { status: 400 });
    }

    const created = await createEdge(project, edge);
    return NextResponse.json({ success: true, edge: created });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const project = searchParams.get('project');
    const id = searchParams.get('id');
    if (!project || !id) {
      return NextResponse.json({ error: 'project and id are required' }, { status: 400 });
    }

    await deleteEdge(project, id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
