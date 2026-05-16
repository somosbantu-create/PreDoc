import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mmudlepfnxxnjjdvdvps.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get('documentId') || 'default';

    // We'll reuse the documents table or create a specific canvas_state table if needed.
    // For MVP, lets use a simple dedicated table or fallback to documents.
    // Assuming a 'canvas_state' table exists or creating it on the fly is hard,
    // we will store it in the 'documents' table under type 'canvas_state'

    const { data, error } = await supabase
      .from('documents')
      .select('metadata')
      .eq('type', 'canvas_state')
      .eq('title', documentId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is no rows returned
        throw error;
    }

    return NextResponse.json({ success: true, data: data?.metadata?.tldraw || null });
  } catch (error: any) {
    console.error('Canvas Get Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { documentId, state } = await req.json();

    const id = documentId || 'default';

    // Upsert logic (checking if exists first for simplicity)
    const { data: existing } = await supabase
      .from('documents')
      .select('id')
      .eq('type', 'canvas_state')
      .eq('title', id)
      .single();

    if (existing) {
       await supabase.from('documents').update({ metadata: { tldraw: state } }).eq('id', existing.id);
    } else {
       await supabase.from('documents').insert([{ title: id, content: 'canvas data', type: 'canvas_state', metadata: { tldraw: state } }]);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Canvas Post Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
