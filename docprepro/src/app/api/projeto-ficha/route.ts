import { erro, ok } from '@/lib/api';
import { lerFichaProjeto, MODOS_DOCUMENTAIS, salvarFichaProjeto } from '@/lib/projeto-ficha';

export async function GET(req: Request) {
  try {
    const projeto = new URL(req.url).searchParams.get('project');
    if (!projeto) return erro('project é obrigatório', 400);
    return ok({ ficha: await lerFichaProjeto(projeto), modos: MODOS_DOCUMENTAIS });
  } catch (e) {
    return erro(e);
  }
}

export async function PUT(req: Request) {
  try {
    const { project, ...patch } = await req.json();
    if (!project) return erro('project é obrigatório', 400);
    return ok({ ficha: await salvarFichaProjeto(project, patch) });
  } catch (e) {
    return erro(e);
  }
}
