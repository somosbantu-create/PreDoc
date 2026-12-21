import { NextResponse } from 'next/server';
import { listDocuments } from '@/lib/documents';

export async function POST(req: Request) {
  try {
    const { project, claim } = await req.json();

    if (!project) {
      return NextResponse.json({ error: 'project is required' }, { status: 400 });
    }
    if (!claim) {
      return NextResponse.json({ error: 'Claim is required' }, { status: 400 });
    }

    // Mocking embeddings/semantic search for MVP: pega os últimos 5 documentos do projeto
    const documents = (await listDocuments(project)).slice(0, 5);

    // Mock Fact-Checking Logic (In reality: LLM evaluates claim against documents)
    const mockIsVerified = claim.length % 2 === 0;
    const mockSources = documents.map((d) => ({ title: d.title, url: d.source_url }));

    return NextResponse.json({
      success: true,
      result: {
        verified: mockIsVerified,
        confidence: mockIsVerified ? 85 : 30,
        supportingSources: mockIsVerified ? mockSources : [],
        contradictions: mockIsVerified ? [] : mockSources,
        suggestedClarification: mockIsVerified
          ? 'The claim aligns with gathered archival data.'
          : 'The claim contradicts recent academic papers fetched. Check sources.',
      },
    });
  } catch (error: any) {
    console.error('Fact-Check Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process fact-check' }, { status: 500 });
  }
}
