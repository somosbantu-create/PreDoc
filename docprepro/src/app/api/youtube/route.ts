import { NextResponse } from 'next/server';
import { YoutubeTranscript } from 'youtube-transcript';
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

    const transcript = await YoutubeTranscript.fetchTranscript(url);
    const textContent = transcript.map((t) => t.text).join(' ');

    const videoIdMatch = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11}).*/);
    const videoId = videoIdMatch ? videoIdMatch[1] : 'Unknown Video';
    const title = `YouTube Transcript: ${videoId}`;

    const document = await createDocument(project, {
      title,
      content: textContent,
      type: 'youtube',
      source_url: url,
      metadata: { videoId, original_transcript: transcript.slice(0, 10) },
    });

    let autoLinkedNodes = 0;
    try {
      const embedding = await embedText(textContent, 'RETRIEVAL_DOCUMENT');
      const { suggestedEdges } = await autoLinkDocument({
        projectSlug: project,
        documentId: document.id,
        nodeType: 'SOURCE',
        nodeContent: `Video: ${title}`,
        embedding,
        metadata: { source_url: url },
      });
      autoLinkedNodes = suggestedEdges;
    } catch (autoLinkError: any) {
      console.error('AutoLink failed (document was still saved):', autoLinkError.message);
    }

    return NextResponse.json({ success: true, document, autoLinkedNodes });
  } catch (error: any) {
    console.error('YouTube Fetch Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch transcript' }, { status: 500 });
  }
}
