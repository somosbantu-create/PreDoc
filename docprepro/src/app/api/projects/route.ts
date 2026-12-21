import { NextResponse } from 'next/server';
import { createProject, listProjects } from '@/lib/projects';
import { atualizarNotaNoCofre } from '@/lib/cofre';
import { fichaVazia } from '@/lib/projeto-ficha';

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
    const { title } = await req.json();
    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'title is required' }, { status: 400 });
    }
    const project = await createProject(title);
    await atualizarNotaNoCofre(project.slug, project.title, fichaVazia()).catch((e) => console.error('Cofre:', e));
    return NextResponse.json({ success: true, project });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create project' }, { status: 500 });
  }
}
