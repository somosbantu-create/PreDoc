import { NextResponse } from 'next/server';
import { erro, ok } from '@/lib/api';
import {
  apagarExecucao,
  ASSISTENTES,
  executarAssistente,
  listarExecucoes,
  montarDossie,
  type TipoAssistente,
} from '@/lib/assistentes';
import { getProject } from '@/lib/projects';
import path from 'path';
import { getProjectDir, gravarArquivo } from '@/lib/data-dir';

// GET ?project=x               -> execuções e descrição dos assistentes
// GET ?project=x&formato=dossie -> dossiê em Markdown para baixar
export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const projeto = sp.get('project');
    if (!projeto) return erro('project é obrigatório', 400);
    if (sp.get('formato') === 'dossie') {
      const info = await getProject(projeto);
      const md = await montarDossie(projeto, info?.title ?? projeto);
      // Uma cópia fica no projeto, com a data invertida no nome (regra do segundo cérebro).
      const data = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      await gravarArquivo(path.join(getProjectDir(projeto), 'dossies', `${data}_dossie.md`), md);
      return new NextResponse(md, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="dossie-${projeto}.md"`,
        },
      });
    }
    return ok({ assistentes: ASSISTENTES, execucoes: await listarExecucoes(projeto) });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(req: Request) {
  try {
    const { project, tipo, entrada } = await req.json();
    if (!project || !(tipo in ASSISTENTES)) return erro('project e tipo (pesquisador|checador|provocador) são obrigatórios', 400);
    return ok({ execucao: await executarAssistente(project, tipo as TipoAssistente, String(entrada ?? '')) });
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
    await apagarExecucao(projeto, id);
    return ok({});
  } catch (e) {
    return erro(e);
  }
}
