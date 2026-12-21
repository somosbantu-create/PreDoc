import { NextResponse } from 'next/server';
import { listDocuments } from '@/lib/documents';
import { listNodes } from '@/lib/graph';
import { getAllEmbeddings } from '@/lib/embeddings-store';
import { embedText, generateAnswer } from '@/lib/embeddings';
import { cosineSimilarity } from '@/lib/similarity';
import { verificarCitacoes } from '@/lib/citacoes';

const TOP_K = 5;

export async function POST(req: Request) {
  try {
    const { project, prompt, templateType, query } = await req.json();

    if (!project) {
      return NextResponse.json({ error: 'project is required' }, { status: 400 });
    }

    if (templateType) {
      return await handlePromptExport(project, prompt, templateType);
    }

    if (!query) {
      return NextResponse.json({ error: 'query is required' }, { status: 400 });
    }

    return await handleRealRag(project, query);
  } catch (error: any) {
    console.error('RAG Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process RAG request' }, { status: 500 });
  }
}

async function handleRealRag(project: string, query: string) {
  const [documents, embeddings] = await Promise.all([listDocuments(project), getAllEmbeddings(project)]);

  const queryEmbedding = await embedText(query, 'RETRIEVAL_QUERY');

  const ranked = documents
    .filter((doc) => embeddings[doc.id])
    .map((doc) => ({ doc, similarity: cosineSimilarity(queryEmbedding, embeddings[doc.id]) }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, TOP_K);

  if (ranked.length === 0) {
    return NextResponse.json({
      success: true,
      answer: 'Nenhum documento encontrado neste projeto ainda. Ingira fontes em /docs antes de perguntar.',
      sources: [],
    });
  }

  const contextBlock = ranked
    .map(({ doc, similarity }, i) => `[Fonte ${i + 1}] "${doc.title}" (similaridade: ${similarity.toFixed(2)})\n${doc.content.slice(0, 4000)}`)
    .join('\n\n---\n\n');

  const prompt = `Você é um assistente de pesquisa para pré-produção de documentário. Responda à pergunta do usuário estritamente com base nas fontes abaixo. Sempre que usar uma informação, cite a fonte pelo número com um trecho copiado literalmente dela, assim: [Fonte 1: "trecho exato"]. Não invente fontes nem trechos. Se as fontes não tiverem a resposta, diga isso claramente.

FONTES:
${contextBlock}

PERGUNTA: ${query}

RESPOSTA (com citações):`;

  const answer = await generateAnswer(prompt);
  // Conferência por código: a fonte citada existe e o trecho está mesmo no texto enviado ao modelo.
  const verificacao = verificarCitacoes(
    answer,
    ranked.map(({ doc }) => ({ titulo: doc.title, texto: doc.content.slice(0, 4000) }))
  );

  return NextResponse.json({
    success: true,
    answer,
    verificacao,
    sources: ranked.map(({ doc, similarity }) => ({
      title: doc.title,
      source_url: doc.source_url,
      similarity: Number(similarity.toFixed(4)),
    })),
  });
}

async function handlePromptExport(project: string, prompt: string, templateType: string) {
  const [documents, nodes] = await Promise.all([listDocuments(project), listNodes(project)]);

  const contextText = documents.length
    ? documents.map((d) => `--- Document: ${d.title} ---\n${d.content}`).join('\n\n')
    : 'No context found.';
  const nodesContext = nodes.length
    ? nodes.map((n) => `[${n.type}]: ${n.content}`).join('\n')
    : 'No nodes found.';

  let generatedContent = `### PRE-DOC NARRATIVE ENGINE PROMPT EXPORT ###\n\n`;
  generatedContent += `**INSTRUÇÃO:** Atue como o Roteirista/Diretor de um Documentário. Use estritamente o contexto abaixo para gerar o material solicitado.\n\n`;

  if (templateType === 'roteiro') {
    generatedContent += `**TAREFA:** Escreva um rascunho de roteiro (formato master scene) baseado neste tema: "${prompt || 'Tema Geral'}"\n\n`;
  } else if (templateType === 'pitch-deck') {
    generatedContent += `**TAREFA:** Crie um Pitch Deck estruturado (Logline, Visão do Diretor, Contexto Histórico, Personagens) para o projeto. Baseie-se unicamente nas entidades do Grafo e nos Documentos abaixo.\n\n`;
  } else {
    generatedContent += `**TAREFA:** Responda ou estruture o seguinte pedido: "${prompt}"\n\n`;
  }

  generatedContent += `===================================\n`;
  generatedContent += `🔍 **KNOWLEDGE GRAPH (Entidades Ativas):**\n${nodesContext}\n\n`;
  generatedContent += `===================================\n`;
  generatedContent += `📚 **DOCUMENTOS DE PESQUISA (Transcrições e Textos):**\n${contextText}\n\n`;
  generatedContent += `===================================\n`;
  generatedContent += `Por favor, gere a resposta agora baseado nos dados acima.`;

  return NextResponse.json({
    success: true,
    result: generatedContent,
    isPromptExport: true,
    sources_used: documents.map((d) => d.title),
  });
}
