import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mmudlepfnxxnjjdvdvps.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export async function POST(req: Request) {
  try {
    const { prompt, templateType } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    // 1. Retrieve context from Supabase (Mocking RAG retrieval)
    const { data: documents, error } = await supabase
      .from('documents')
      .select('title, content')
      .limit(3);

    if (error) throw error;

    const context = documents ? documents.map(d => d.content).join('\n\n') : 'No context found.';

    // 2. Generate content (Mock LLM response for MVP)
    // In a real scenario, this would call OpenAI/Anthropic with `prompt` and `context`

    let generatedContent = '';

    if (templateType === 'roteiro') {
        generatedContent = `[CENA 1 - EXTERNA - DIA]\n\nBaseado nas suas pesquisas: ${documents?.[0]?.title || 'Tema'}\n\nA câmera desliza lentamente sobre os arquivos esquecidos...\n\nCONTEXTO EXTRAÍDO:\n${context.substring(0, 150)}...`;
    } else if (templateType === 'pitch-deck') {
        generatedContent = `# SLIDE 1: LOGLINE\n\nUm documentário que revela a verdade sobre...\n\n# SLIDE 2: CONTEXTO HISTÓRICO\n\nCom base nas pesquisas:\n${context.substring(0, 150)}...`;
    } else {
        generatedContent = `Análise Geral da Inteligência:\n\nSua pesquisa foca em:\n${context.substring(0, 200)}...\n\nSugestão: Conecte o personagem X ao evento Y.`;
    }

    return NextResponse.json({
        success: true,
        result: generatedContent,
        sources_used: documents?.map(d => d.title) || []
    });

  } catch (error: any) {
    console.error('RAG Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process RAG request' }, { status: 500 });
  }
}
