import { createEdge, createNode, listNodes, type GraphNode } from './graph';
import { getAllEmbeddings, setEmbedding } from './embeddings-store';
import { cosineSimilarity } from './similarity';

// 0.45 foi medido em 22/12/2026 com o embeddinggemma: textos sobre o mesmo assunto ficam entre 0,47 e 0,77;
// textos sem relação ficam abaixo de 0,32. O valor antigo (0,78) vinha do embedding do Gemini e não sugeria nada.
const DEFAULT_THRESHOLD = Number(process.env.AUTOLINK_THRESHOLD ?? 0.45);

export type AutoLinkResult = {
  node: GraphNode;
  suggestedEdges: number;
};

export async function autoLinkDocument(params: {
  projectSlug: string;
  documentId: string;
  nodeType: GraphNode['type'];
  nodeContent: string;
  embedding: number[];
  metadata?: Record<string, unknown>;
  threshold?: number;
}): Promise<AutoLinkResult> {
  const { projectSlug, documentId, nodeType, nodeContent, embedding, metadata, threshold } = params;
  const similarityThreshold = threshold ?? DEFAULT_THRESHOLD;

  const [existingEmbeddings, existingNodes] = await Promise.all([
    getAllEmbeddings(projectSlug),
    listNodes(projectSlug),
  ]);

  await setEmbedding(projectSlug, documentId, embedding);

  const node = await createNode(projectSlug, {
    type: nodeType,
    content: nodeContent,
    metadata: { ...metadata, document_id: documentId },
  });

  let suggestedEdges = 0;
  for (const [otherDocumentId, otherEmbedding] of Object.entries(existingEmbeddings)) {
    if (otherDocumentId === documentId) continue;

    const similarity = cosineSimilarity(embedding, otherEmbedding);
    if (similarity < similarityThreshold) continue;

    const otherNode = existingNodes.find((n) => n.metadata?.document_id === otherDocumentId);
    if (!otherNode) continue;

    await createEdge(projectSlug, {
      source_id: node.id,
      target_id: otherNode.id,
      type: 'RELATED',
      estado: 'sugerida',
      strength: Number(similarity.toFixed(4)),
      notes: 'Sugerido automaticamente por similaridade de embeddings (AutoLink).',
    });
    suggestedEdges += 1;
  }

  return { node, suggestedEdges };
}
