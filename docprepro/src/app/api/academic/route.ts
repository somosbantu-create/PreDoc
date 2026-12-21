import { NextResponse } from 'next/server';
import axios from 'axios';
import { createDocument } from '@/lib/documents';
import { embedText } from '@/lib/embeddings';
import { autoLinkDocument } from '@/lib/autolink';

export async function POST(req: Request) {
  try {
    const { project, query } = await req.json();

    if (!project) {
      return NextResponse.json({ error: 'project is required' }, { status: 400 });
    }
    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    const response = await axios.get(
      `http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=3`
    );
    const xmlData = response.data;

    const entries: { title: string; content: string; source_url: string | null }[] = [];
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let match;

    while ((match = entryRegex.exec(xmlData)) !== null) {
      const entryXml = match[1];
      const titleMatch = /<title>([\s\S]*?)<\/title>/.exec(entryXml);
      const summaryMatch = /<summary>([\s\S]*?)<\/summary>/.exec(entryXml);
      const idMatch = /<id>([\s\S]*?)<\/id>/.exec(entryXml);

      if (titleMatch && summaryMatch) {
        entries.push({
          title: titleMatch[1].replace(/\n/g, ' ').trim(),
          content: summaryMatch[1].replace(/\n/g, ' ').trim(),
          source_url: idMatch ? idMatch[1].trim() : null,
        });
      }
    }

    if (entries.length === 0) {
      return NextResponse.json({ success: true, message: 'No papers found', documents: [] });
    }

    const insertedDocs = [];
    for (const entry of entries) {
      const document = await createDocument(project, {
        title: entry.title,
        content: entry.content,
        type: 'academic',
        source_url: entry.source_url,
        metadata: { source: 'arXiv', search_query: query },
      });

      try {
        const embedding = await embedText(entry.content, 'RETRIEVAL_DOCUMENT');
        await autoLinkDocument({
          projectSlug: project,
          documentId: document.id,
          nodeType: 'DOCUMENT',
          nodeContent: `Paper: ${entry.title.substring(0, 50)}`,
          embedding,
          metadata: { source_url: entry.source_url },
        });
      } catch (autoLinkError: any) {
        console.error('AutoLink failed (document was still saved):', autoLinkError.message);
      }

      insertedDocs.push(document);
    }

    return NextResponse.json({ success: true, documents: insertedDocs });
  } catch (error: any) {
    console.error('Academic Fetch Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch academic papers' }, { status: 500 });
  }
}
