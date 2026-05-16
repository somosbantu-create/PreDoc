import { NextResponse } from 'next/server';
import { YoutubeTranscript } from 'youtube-transcript';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mmudlepfnxxnjjdvdvps.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export async function POST(req: Request) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const transcript = await YoutubeTranscript.fetchTranscript(url);
    const textContent = transcript.map(t => t.text).join(' ');

    // Extract video ID for basic title
    const videoIdMatch = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11}).*/);
    const videoId = videoIdMatch ? videoIdMatch[1] : 'Unknown Video';
    const title = `YouTube Transcript: ${videoId}`;

    // 1. Ingest into Documents
    const { data: docData, error: docError } = await supabase
      .from('documents')
      .insert([
        {
          title: title,
          content: textContent,
          type: 'youtube',
          source_url: url,
          metadata: { videoId, original_transcript: transcript.slice(0, 10) }
        }
      ])
      .select()
      .single();

    if (docError) throw docError;

    // 2. AutoLink: Create Graph Node automatically
    const { error: nodeError } = await supabase
      .from('graph_nodes')
      .insert([
        {
          type: 'SOURCE',
          content: `Video: ${title}`,
          metadata: { document_id: docData.id, source_url: url }
        }
      ]);

    if (nodeError) console.error('Failed to create AutoLink Graph Node:', nodeError);

    return NextResponse.json({ success: true, document: docData });
  } catch (error: any) {
    console.error('YouTube Fetch Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch transcript' }, { status: 500 });
  }
}
