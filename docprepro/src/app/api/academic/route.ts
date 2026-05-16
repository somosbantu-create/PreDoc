import { NextResponse } from 'next/server';
import axios from 'axios';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mmudlepfnxxnjjdvdvps.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export async function POST(req: Request) {
  try {
    const { query } = await req.json();

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    // Call arXiv API
    const response = await axios.get(`http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=3`);
    const xmlData = response.data;

    // Very basic regex XML parsing for MVP
    const entries = [];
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
             source_url: idMatch ? idMatch[1].trim() : null
         });
      }
    }

    if (entries.length === 0) {
        return NextResponse.json({ success: true, message: 'No papers found', documents: [] });
    }

    const insertedDocs = [];
    for (const entry of entries) {
      const { data, error } = await supabase
        .from('documents')
        .insert([
          {
            title: entry.title,
            content: entry.content,
            type: 'academic',
            source_url: entry.source_url,
            metadata: { source: 'arXiv', search_query: query }
          }
        ])
        .select()
        .single();

      if (!error && data) {
          insertedDocs.push(data);
      }
    }

    return NextResponse.json({ success: true, documents: insertedDocs });
  } catch (error: any) {
    console.error('Academic Fetch Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch academic papers' }, { status: 500 });
  }
}
