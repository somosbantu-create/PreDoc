import { NextResponse } from 'next/server';
import { createProject, listProjects } from '@/lib/projects';
import { registrarNoEstudio, sincronizarEstudio } from '@/lib/cofre';

export async function GET() {
  try {
    const projects = await listProjects();
    return NextResponse.json({ success: true, projects });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { title, cliente, nome, prazo, tema, pergunta, briefing } = await req.json();
    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'title is required' }, { status: 400 });
    }
    const project = await createProject(title, { cliente, nome, prazo, tema, pergunta, briefing });
    await sincronizarEstudio(project.slug).catch((e) => console.error('Estúdio:', e));
    await registrarNoEstudio(project.slug, title, cliente ?? '').catch((e) => console.error('Registro:', e));
    return NextResponse.json({ success: true, project });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create project' }, { status: 500 });
  }
}
