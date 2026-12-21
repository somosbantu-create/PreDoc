import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import axios from 'axios';
import { createDocument } from '@/lib/documents';
import { embedText } from '@/lib/embeddings';
import { autoLinkDocument } from '@/lib/autolink';

export async function POST(req: Request) {
  try {
    const { project, url } = await req.json();

    if (!project) {
      return NextResponse.json({ error: 'project is required' }, { status: 400 });
    }
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const response = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });

    const $ = cheerio.load(response.data);
    $('script, style, nav, footer, header, aside').remove();

    const title = $('title').text() || 'Scraped Document';
    const content = $('body').text().replace(/\s+/g, ' ').trim();
    const trimmedContent = content.substring(0, 50000);

    const document = await createDocument(project, {
      title,
      content: trimmedContent,
      type: 'web',
      source_url: url,
      metadata: { scraped_at: new Date().toISOString() },
    });

    let autoLinkedNodes = 0;
    try {
      const embedding = await embedText(trimmedContent, 'RETRIEVAL_DOCUMENT');
      const { suggestedEdges } = await autoLinkDocument({
        projectSlug: project,
        documentId: document.id,
        nodeType: 'DOCUMENT',
        nodeContent: `Web: ${title.substring(0, 50)}`,
        embedding,
        metadata: { source_url: url },
      });
      autoLinkedNodes = suggestedEdges;
    } catch (autoLinkError: any) {
      console.error('AutoLink failed (document was still saved):', autoLinkError.message);
    }

    return NextResponse.json({ success: true, document, autoLinkedNodes });
  } catch (error: any) {
    console.error('Scrape Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to scrape URL' }, { status: 500 });
  }
}
