import { erro, ok } from '@/lib/api';
import { aprovarArestas, deleteEdge, listEdges, listNodes } from '@/lib/graph';

// Relações sugeridas por assistentes (AutoLink) esperam aprovação humana, em lote.
// Relações antigas do AutoLink, criadas antes do campo "estado", contam como sugeridas.
const ehSugerida = (e: { estado?: string; notes?: string }) =>
  e.estado === 'sugerida' || (!e.estado && (e.notes ?? '').includes('AutoLink'));

export async function GET(req: Request) {
  try {
    const projeto = new URL(req.url).searchParams.get('project');
    if (!projeto) return erro('project é obrigatório', 400);
    const [arestas, nos] = await Promise.all([listEdges(projeto), listNodes(projeto)]);
    const nome = (id: string) => nos.find((n) => n.id === id)?.content ?? '(removido)';
    const sugeridas = arestas
      .filter(ehSugerida)
      .map((e) => ({ ...e, origem: nome(e.source_id), destino: nome(e.target_id) }))
      .sort((a, b) => (b.strength ?? 0) - (a.strength ?? 0));
    return ok({ sugeridas, aprovadas: arestas.length - sugeridas.length });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(req: Request) {
  try {
    const { project, acao, ids } = await req.json();
    if (!project || !['aprovar', 'rejeitar'].includes(acao) || !Array.isArray(ids)) {
      return erro('project, acao (aprovar|rejeitar) e ids são obrigatórios', 400);
    }
    if (acao === 'rejeitar') {
      for (const id of ids) await deleteEdge(project, id);
    } else {
      await aprovarArestas(project, ids);
    }
    return ok({ alteradas: ids.length });
  } catch (e) {
    return erro(e);
  }
}
