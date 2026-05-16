import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import axios from 'axios';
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

    const response = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });

    const $ = cheerio.load(response.data);

    // Basic cleaning
    $('script, style, nav, footer, header, aside').remove();

    const title = $('title').text() || 'Scraped Document';
    const content = $('body').text().replace(/\s+/g, ' ').trim();

    const { data, error } = await supabase
      .from('documents')
      .insert([
        {
          title: title,
          content: content.substring(0, 50000), // Limit size for DB
          type: 'web',
          source_url: url,
          metadata: { scraped_at: new Date().toISOString() }
        }
      ])
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, document: data });
  } catch (error: any) {
    console.error('Scrape Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to scrape URL' }, { status: 500 });
  }
}
