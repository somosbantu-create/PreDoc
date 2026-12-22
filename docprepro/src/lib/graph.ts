import { randomUUID } from 'crypto';
import {
  ensureProjectTree,
  getEdgesFilePath,
  getNodesFilePath,
  comTrava,
  readJsonFile,
  writeJsonFile,
} from './data-dir';

export type GraphNode = {
  id: string;
  type: 'CONCEPT' | 'SOURCE' | 'PERSON' | 'LOCATION' | 'SCENE' | 'DOCUMENT';
  content: string;
  position_x?: number;
  position_y?: number;
  position_z?: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type GraphEdge = {
  id: string;
  source_id: string;
  target_id: string;
  type: string;
  strength?: number;
  notes?: string;
  // Relações vindas de assistentes nascem "sugerida" e só contam depois de aprovadas (em lote).
  estado?: 'sugerida' | 'aprovada';
  createdAt: string;
};

export async function listNodes(projectSlug: string): Promise<GraphNode[]> {
  return readJsonFile<GraphNode[]>(getNodesFilePath(projectSlug), []);
}

export async function listEdges(projectSlug: string): Promise<GraphEdge[]> {
  return readJsonFile<GraphEdge[]>(getEdgesFilePath(projectSlug), []);
}

export async function createNode(
  projectSlug: string,
  node: Omit<GraphNode, 'id' | 'createdAt'>
): Promise<GraphNode> {
  return comTrava(`grafo:${projectSlug}`, async () => {
    await ensureProjectTree(projectSlug);
    const nodes = await listNodes(projectSlug);
    const newNode: GraphNode = { ...node, id: randomUUID(), createdAt: new Date().toISOString() };
    nodes.push(newNode);
    await writeJsonFile(getNodesFilePath(projectSlug), nodes);
    return newNode;
  });
}

export async function updateNode(
  projectSlug: string,
  id: string,
  patch: Partial<Omit<GraphNode, 'id' | 'createdAt'>>
): Promise<GraphNode | null> {
  return comTrava(`grafo:${projectSlug}`, async () => {
    const nodes = await listNodes(projectSlug);
    const index = nodes.findIndex((n) => n.id === id);
    if (index === -1) return null;
    nodes[index] = { ...nodes[index], ...patch };
    await writeJsonFile(getNodesFilePath(projectSlug), nodes);
    return nodes[index];
  });
}

export async function deleteNode(projectSlug: string, id: string): Promise<void> {
  return comTrava(`grafo:${projectSlug}`, async () => {
    const nodes = await listNodes(projectSlug);
    await writeJsonFile(getNodesFilePath(projectSlug), nodes.filter((n) => n.id !== id));

    const edges = await listEdges(projectSlug);
    const remaining = edges.filter((e) => e.source_id !== id && e.target_id !== id);
    await writeJsonFile(getEdgesFilePath(projectSlug), remaining);
  });
}

export async function createEdge(
  projectSlug: string,
  edge: Omit<GraphEdge, 'id' | 'createdAt'>
): Promise<GraphEdge> {
  return comTrava(`grafo:${projectSlug}`, async () => {
    await ensureProjectTree(projectSlug);
    const edges = await listEdges(projectSlug);
    const newEdge: GraphEdge = { ...edge, id: randomUUID(), createdAt: new Date().toISOString() };
    edges.push(newEdge);
    await writeJsonFile(getEdgesFilePath(projectSlug), edges);
    return newEdge;
  });
}

export async function deleteEdge(projectSlug: string, id: string): Promise<void> {
  return comTrava(`grafo:${projectSlug}`, async () => {
    const edges = await listEdges(projectSlug);
    await writeJsonFile(getEdgesFilePath(projectSlug), edges.filter((e) => e.id !== id));
  });
}

export async function getGraphData(projectSlug: string) {
  const [nodes, links] = await Promise.all([listNodes(projectSlug), listEdges(projectSlug)]);

  const groupFor = (type: GraphNode['type']) =>
    type === 'CONCEPT' ? 1 : type === 'PERSON' ? 2 : type === 'SOURCE' ? 3 : 4;

  return {
    nodes: nodes.map((n) => ({ ...n, name: n.content, group: groupFor(n.type) })),
    links: links.map((l) => ({ ...l, source: l.source_id, target: l.target_id })),
  };
}

export async function aprovarArestas(projectSlug: string, ids: string[]): Promise<void> {
  return comTrava(`grafo:${projectSlug}`, async () => {
    const alvo = new Set(ids);
    const edges = await listEdges(projectSlug);
    await writeJsonFile(
      getEdgesFilePath(projectSlug),
      edges.map((e) => (alvo.has(e.id) ? { ...e, estado: 'aprovada' as const } : e))
    );
  });
}
