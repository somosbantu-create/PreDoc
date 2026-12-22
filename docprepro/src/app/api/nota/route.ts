import { erro, ok } from '@/lib/api';
import { createDocument } from '@/lib/documents';
import { embedText } from '@/lib/embeddings';
import { autoLinkDocument } from '@/lib/autolink';

// Fonte escrita ou colada à mão: anotação de campo, trecho de livro, transcrição, PDF copiado.
export async function POST(req: Request) {
  try {
    const { project, titulo, texto, source_url, sensivel } = await req.json();
    if (!project || !titulo?.trim() || !texto?.trim()) return erro('project, titulo e texto são obrigatórios', 400);
    const document = await createDocument(project, {
      title: titulo.trim(),
      content: texto.trim(),
      type: 'nota',
      source_url: source_url?.trim() || null,
      metadata: { sensivel: Boolean(sensivel), adicionado_em: new Date().toISOString() },
    });
    let relacoesSugeridas = 0;
    let indexada = true;
    try {
      const embedding = await embedText(texto, 'RETRIEVAL_DOCUMENT', { sensivel: Boolean(sensivel) });
      const r = await autoLinkDocument({
        projectSlug: project,
        documentId: document.id,
        nodeType: 'SOURCE',
        nodeContent: `Nota: ${titulo.trim().slice(0, 50)}`,
        embedding,
      });
      relacoesSugeridas = r.suggestedEdges;
    } catch (e) {
      indexada = false;
      console.error('AutoLink falhou (a nota foi salva):', e);
    }
    return ok({ document, relacoesSugeridas, indexada });
  } catch (e) {
    return erro(e);
  }
}
