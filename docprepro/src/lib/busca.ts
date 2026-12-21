import { listDocuments, type Document } from './documents';
import { getAllEmbeddings } from './embeddings-store';
import { embedText } from './embeddings';
import { cosineSimilarity } from './similarity';

// Busca semântica nas fontes do projeto. Usada pelo RAG e pelos assistentes.
export async function buscarFontes(
  projeto: string,
  consulta: string,
  k = 5
): Promise<{ doc: Document; similaridade: number }[]> {
  const [documentos, embeddings] = await Promise.all([listDocuments(projeto), getAllEmbeddings(projeto)]);
  const comVetor = documentos.filter((d) => embeddings[d.id]);
  if (!comVetor.length) return [];
  const vetor = await embedText(consulta, 'RETRIEVAL_QUERY');
  return comVetor
    .map((doc) => ({ doc, similaridade: cosineSimilarity(vetor, embeddings[doc.id]) }))
    .sort((a, b) => b.similaridade - a.similaridade)
    .slice(0, k);
}
