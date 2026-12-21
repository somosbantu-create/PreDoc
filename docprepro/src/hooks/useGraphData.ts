'use client'

import { useCallback, useEffect, useState } from 'react';

export type GraphNodeUI = {
  id: string;
  type: string;
  content: string;
  name: string;
  group: number;
  metadata?: Record<string, unknown>;
  x?: number;
  y?: number;
  z?: number;
};

export type GraphLinkUI = {
  id: string;
  source: string;
  target: string;
  type: string;
  strength?: number;
};

export type GraphData = {
  nodes: GraphNodeUI[];
  links: GraphLinkUI[];
};

const EMPTY_DATA: GraphData = { nodes: [], links: [] };

export function useGraphData(projectSlug: string | null | undefined) {
  const [data, setData] = useState<GraphData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!projectSlug) {
      setData(EMPTY_DATA);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [nodesRes, edgesRes] = await Promise.all([
        fetch(`/api/graph/nodes?project=${encodeURIComponent(projectSlug)}`),
        fetch(`/api/graph/edges?project=${encodeURIComponent(projectSlug)}`),
      ]);
      const nodesData = await nodesRes.json();
      const edgesData = await edgesRes.json();

      if (!nodesData.success) throw new Error(nodesData.error || 'Failed to load nodes');
      if (!edgesData.success) throw new Error(edgesData.error || 'Failed to load edges');

      const groupFor = (type: string) =>
        type === 'CONCEPT' ? 1 : type === 'PERSON' ? 2 : type === 'SOURCE' ? 3 : 4;

      setData({
        nodes: nodesData.nodes.map((n: any) => ({ ...n, name: n.content, group: groupFor(n.type) })),
        links: edgesData.edges.map((e: any) => ({ ...e, source: e.source_id, target: e.target_id })),
      });
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar o grafo');
    } finally {
      setLoading(false);
    }
  }, [projectSlug]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addNode = useCallback(
    async (content: string, type: string = 'CONCEPT') => {
      if (!projectSlug) return;
      const res = await fetch('/api/graph/nodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectSlug, type, content }),
      });
      const json = await res.json();
      if (json.success) await refresh();
      return json;
    },
    [projectSlug, refresh]
  );

  const addEdge = useCallback(
    async (sourceName: string, targetName: string) => {
      if (!projectSlug) return;
      const source = data.nodes.find((n) => n.content.toLowerCase() === sourceName.toLowerCase());
      const target = data.nodes.find((n) => n.content.toLowerCase() === targetName.toLowerCase());
      if (!source || !target) {
        setError('Nó de origem ou destino não encontrado pelo nome exato.');
        return;
      }

      const res = await fetch('/api/graph/edges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectSlug, source_id: source.id, target_id: target.id, type: 'RELATED' }),
      });
      const json = await res.json();
      if (json.success) await refresh();
      return json;
    },
    [projectSlug, data.nodes, refresh]
  );

  return { data, loading, error, addNode, addEdge, refresh };
}
