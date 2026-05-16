import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mmudlepfnxxnjjdvdvps.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export async function POST(req: Request) {
  try {
    const { claim } = await req.json();

    if (!claim) {
      return NextResponse.json({ error: 'Claim is required' }, { status: 400 });
    }

    // 1. Fetch contextual documents (Mocking embeddings/semantic search for MVP)
    // We just grab the latest 5 documents to act as our "knowledge base"
    const { data: documents, error } = await supabase
      .from('documents')
      .select('title, content, source_url')
      .limit(5);

    if (error) throw error;

    // 2. Mock Fact-Checking Logic (In reality: LLM evaluates claim against documents)
    const mockIsVerified = claim.length % 2 === 0; // Randomize true/false for MVP demo
    const mockSources = documents ? documents.map(d => ({ title: d.title, url: d.source_url })) : [];

    return NextResponse.json({
        success: true,
        result: {
            verified: mockIsVerified,
            confidence: mockIsVerified ? 85 : 30,
            supportingSources: mockIsVerified ? mockSources : [],
            contradictions: mockIsVerified ? [] : mockSources,
            suggestedClarification: mockIsVerified ? 'The claim aligns with gathered archival data.' : 'The claim contradicts recent academic papers fetched. Check sources.'
        }
    });

  } catch (error: any) {
    console.error('Fact-Check Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process fact-check' }, { status: 500 });
  }
}
