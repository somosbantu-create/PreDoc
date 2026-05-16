import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mmudlepfnxxnjjdvdvps.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export type GraphNode = {
  id?: string;
  type: 'CONCEPT' | 'SOURCE' | 'PERSON' | 'LOCATION' | 'SCENE' | 'DOCUMENT';
  content: string;
  position_x?: number;
  position_y?: number;
  position_z?: number;
  metadata?: any;
};

export type GraphEdge = {
  id?: string;
  source_id: string;
  target_id: string;
  type: string;
  strength?: number;
  notes?: string;
};

export async function createNode(node: GraphNode) {
  const { data, error } = await supabase.from('graph_nodes').insert([node]).select().single();
  if (error) throw error;
  return data;
}

export async function getNodes() {
  const { data, error } = await supabase.from('graph_nodes').select('*');
  if (error) throw error;
  return data;
}

export async function createEdge(edge: GraphEdge) {
  const { data, error } = await supabase.from('graph_edges').insert([edge]).select().single();
  if (error) throw error;
  return data;
}

export async function getEdges() {
  const { data, error } = await supabase.from('graph_edges').select('*');
  if (error) throw error;
  return data;
}

export async function getGraphData() {
    const nodes = await getNodes();
    const links = await getEdges();

    return {
        nodes: nodes.map(n => ({ ...n, id: n.id, name: n.content, group: n.type === 'CONCEPT' ? 1 : n.type === 'PERSON' ? 2 : 3 })),
        links: links.map(l => ({ ...l, source: l.source_id, target: l.target_id }))
    };
}
