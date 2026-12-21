import { NextResponse } from 'next/server';
import { createProject, listProjects } from '@/lib/projects';
import { sincronizarEstudio } from '@/lib/cofre';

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
    await sincronizarEstudio(project.slug).catch((e) => console.error('Estúdio:', e));
    return NextResponse.json({ success: true, project });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create project' }, { status: 500 });
  }
}
