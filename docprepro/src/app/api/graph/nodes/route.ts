import { NextResponse } from 'next/server';
import { createNode, deleteNode, listNodes, updateNode } from '@/lib/graph';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const project = searchParams.get('project');
    if (!project) return NextResponse.json({ error: 'project is required' }, { status: 400 });

    const nodes = await listNodes(project);
    return NextResponse.json({ success: true, nodes });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { project, ...node } = await req.json();
    if (!project) return NextResponse.json({ error: 'project is required' }, { status: 400 });

    const created = await createNode(project, node);
    return NextResponse.json({ success: true, node: created });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { project, id, ...patch } = await req.json();
    if (!project || !id) {
      return NextResponse.json({ error: 'project and id are required' }, { status: 400 });
    }

    const updated = await updateNode(project, id, patch);
    if (!updated) return NextResponse.json({ error: 'Node not found' }, { status: 404 });
    return NextResponse.json({ success: true, node: updated });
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

    await deleteNode(project, id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
