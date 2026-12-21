import { NextResponse } from 'next/server';
import { getCanvasSnapshot, saveCanvasSnapshot } from '@/lib/canvas-store';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const project = searchParams.get('project');
    if (!project) return NextResponse.json({ error: 'project is required' }, { status: 400 });

    const snapshot = await getCanvasSnapshot(project);
    return NextResponse.json({ success: true, data: snapshot });
  } catch (error: any) {
    console.error('Canvas Get Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { project, snapshot } = await req.json();
    if (!project) return NextResponse.json({ error: 'project is required' }, { status: 400 });

    await saveCanvasSnapshot(project, snapshot);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Canvas Post Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
