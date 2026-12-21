import { erro, ok } from '@/lib/api';
import { executarAssistente } from '@/lib/assistentes';

// Mantida por compatibilidade: agora usa o Checador de verdade (antes era simulação).
export async function POST(req: Request) {
  try {
    const { project, claim } = await req.json();
    if (!project || !claim) return erro('project e claim são obrigatórios', 400);
    return ok({ execucao: await executarAssistente(project, 'checador', claim) });
  } catch (e) {
    return erro(e);
  }
}
