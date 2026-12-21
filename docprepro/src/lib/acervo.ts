import fs from 'fs/promises';
import path from 'path';
import { getProjectDir } from './data-dir';
import { listDocuments } from './documents';
import { listarFichas } from './fichas';
import { createEdge, deleteEdge, listEdges, listNodes, type GraphEdge } from './graph';
import { listarExecucoes } from './assistentes';
import { ROTULO_ESTADO, type Locacao, type Pessoa } from './modelo';

// O acervo junta tudo o que o projeto tem num só grafo: fontes, pessoas, locações,
// mídias da pasta midia/, conceitos e resultados de assistentes. Cada item abre um
// visualizador. As relações vivem em graph/edges.json, ligando ids de itens.

export type TipoItem =
  | 'texto'
  | 'link'
  | 'video_online'
  | 'pessoa'
  | 'locacao'
  | 'imagem'
  | 'audio'
  | 'video'
  | 'pdf'
  | 'arquivo'
  | 'conceito'
  | 'assistente';

export type ItemAcervo = {
  id: string;
  tipo: TipoItem;
  titulo: string;
  resumo: string;
  url?: string | null;
  sensivel?: boolean;
};

export type RelacaoAcervo = {
  id: string;
  origem: string;
  destino: string;
  tipo: string;
  estado: 'sugerida' | 'aprovada';
  forca?: number;
};

export const TIPOS_RELACAO = [
  { id: 'relacionado', nome: 'relacionado a' },
  { id: 'fala_sobre', nome: 'fala sobre' },
  { id: 'aparece_em', nome: 'aparece em' },
  { id: 'filmado_em', nome: 'filmado em' },
  { id: 'cita', nome: 'cita' },
  { id: 'contradiz', nome: 'contradiz' },
  { id: 'confirma', nome: 'confirma' },
] as const;

const EXT: Record<string, { tipo: TipoItem; mime: string }> = {
  '.jpg': { tipo: 'imagem', mime: 'image/jpeg' },
  '.jpeg': { tipo: 'imagem', mime: 'image/jpeg' },
  '.png': { tipo: 'imagem', mime: 'image/png' },
  '.webp': { tipo: 'imagem', mime: 'image/webp' },
  '.gif': { tipo: 'imagem', mime: 'image/gif' },
  '.mp3': { tipo: 'audio', mime: 'audio/mpeg' },
  '.wav': { tipo: 'audio', mime: 'audio/wav' },
  '.m4a': { tipo: 'audio', mime: 'audio/mp4' },
  '.ogg': { tipo: 'audio', mime: 'audio/ogg' },
  '.mp4': { tipo: 'video', mime: 'video/mp4' },
  '.webm': { tipo: 'video', mime: 'video/webm' },
  '.mov': { tipo: 'video', mime: 'video/quicktime' },
  '.pdf': { tipo: 'pdf', mime: 'application/pdf' },
  '.txt': { tipo: 'texto', mime: 'text/plain; charset=utf-8' },
  '.md': { tipo: 'texto', mime: 'text/markdown; charset=utf-8' },
};

export const pastaMidia = (projeto: string) => path.join(getProjectDir(projeto), 'midia');

export function infoArquivo(nome: string) {
  return EXT[path.extname(nome).toLowerCase()] ?? { tipo: 'arquivo' as TipoItem, mime: 'application/octet-stream' };
}

// Impede sair da pasta de mídias (../).
export function caminhoMidia(projeto: string, nome: string): string {
  const base = pastaMidia(projeto);
  const alvo = path.resolve(base, nome);
  if (!alvo.startsWith(path.resolve(base) + path.sep)) throw new Error('Nome de arquivo inválido');
  return alvo;
}

async function listarMidias(projeto: string) {
  const base = pastaMidia(projeto);
  await fs.mkdir(base, { recursive: true });
  const saida: { nome: string; tamanho: number }[] = [];
  async function varrer(dir: string) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await varrer(p);
      else saida.push({ nome: path.relative(base, p).split(path.sep).join('/'), tamanho: (await fs.stat(p)).size });
    }
  }
  await varrer(base);
  return saida;
}

function tipoDaFonte(type: string, url?: string | null): TipoItem {
  if (type === 'youtube') return 'video_online';
  if (type === 'web' && url) return 'link';
  return 'texto';
}

export async function montarAcervo(projeto: string) {
  const [docs, pessoas, locacoes, midias, nos, arestas, execs] = await Promise.all([
    listDocuments(projeto),
    listarFichas(projeto, 'pessoa') as Promise<Pessoa[]>,
    listarFichas(projeto, 'locacao') as Promise<Locacao[]>,
    listarMidias(projeto),
    listNodes(projeto),
    listEdges(projeto),
    listarExecucoes(projeto),
  ]);

  const itens: ItemAcervo[] = [
    ...docs.map((d) => ({
      id: d.id,
      tipo: tipoDaFonte(d.type, d.source_url),
      titulo: d.title,
      resumo: d.content.slice(0, 200),
      url: d.source_url ?? null,
      sensivel: d.metadata?.sensivel === true,
    })),
    ...pessoas.map((p) => ({
      id: p.id,
      tipo: 'pessoa' as const,
      titulo: p.titulo,
      resumo: `${p.papel || 'pessoa'} · ${ROTULO_ESTADO[p.estadoAcesso]}`,
      sensivel: p.sensivel,
    })),
    ...locacoes.map((l) => ({
      id: l.id,
      tipo: 'locacao' as const,
      titulo: l.titulo,
      resumo: `${l.endereco || 'locação'} · ${ROTULO_ESTADO[l.estadoAcesso]}`,
    })),
    ...midias.map((m) => ({
      id: `midia:${m.nome}`,
      tipo: infoArquivo(m.nome).tipo,
      titulo: m.nome,
      resumo: `${(m.tamanho / 1_048_576).toFixed(1)} MB`,
    })),
    ...execs.map((e) => ({
      id: `assistente:${e.id}`,
      tipo: 'assistente' as const,
      titulo: `${e.tipo}: ${e.entrada || 'tema e abordagem'}`.slice(0, 90),
      resumo: e.veredito ?? e.saida.slice(0, 160),
    })),
  ];

  // Nós antigos do grafo apontam para documentos; os demais viram conceitos.
  const traduz = new Map<string, string>();
  for (const n of nos) {
    const doc = n.metadata?.document_id as string | undefined;
    if (doc) traduz.set(n.id, doc);
    else if (!itens.some((i) => i.id === n.id)) {
      itens.push({ id: n.id, tipo: 'conceito', titulo: n.content, resumo: 'conceito' });
    }
  }
  const existe = new Set(itens.map((i) => i.id));
  const relacoes: RelacaoAcervo[] = arestas
    .map((e) => ({
      id: e.id,
      origem: traduz.get(e.source_id) ?? e.source_id,
      destino: traduz.get(e.target_id) ?? e.target_id,
      tipo: e.type === 'RELATED' ? 'relacionado' : e.type,
      estado: (e.estado ?? ((e.notes ?? '').includes('AutoLink') ? 'sugerida' : 'aprovada')) as RelacaoAcervo['estado'],
      forca: e.strength,
    }))
    .filter((r) => existe.has(r.origem) && existe.has(r.destino));

  return { itens, relacoes };
}

export async function detalharItem(projeto: string, id: string) {
  if (id.startsWith('midia:')) {
    const nome = id.slice(6);
    const st = await fs.stat(caminhoMidia(projeto, nome));
    const info = infoArquivo(nome);
    return {
      tipo: info.tipo,
      titulo: nome,
      arquivo: `/api/acervo/arquivo?project=${encodeURIComponent(projeto)}&nome=${encodeURIComponent(nome)}`,
      mime: info.mime,
      tamanho: st.size,
      caminho: caminhoMidia(projeto, nome),
    };
  }
  if (id.startsWith('assistente:')) {
    const e = (await listarExecucoes(projeto)).find((x) => x.id === id.slice(11));
    return e ? { tipo: 'assistente', titulo: e.entrada || 'Tema e abordagem', execucao: e } : null;
  }
  const doc = (await listDocuments(projeto)).find((d) => d.id === id);
  if (doc) {
    return {
      tipo: tipoDaFonte(doc.type, doc.source_url),
      titulo: doc.title,
      url: doc.source_url,
      texto: doc.content,
      videoId: (doc.metadata?.videoId as string) ?? null,
      criadoEm: doc.createdAt,
      origem: doc.type,
    };
  }
  for (const tipo of ['pessoa', 'locacao'] as const) {
    const f = (await listarFichas(projeto, tipo)).find((x) => x.id === id);
    if (f) return { tipo, titulo: f.titulo, ficha: f };
  }
  const no = (await listNodes(projeto)).find((n) => n.id === id);
  if (no) return { tipo: 'conceito', titulo: no.content };
  return null;
}

export async function ligar(projeto: string, origem: string, destino: string, tipo: string, nota?: string): Promise<GraphEdge> {
  return createEdge(projeto, { source_id: origem, target_id: destino, type: tipo, estado: 'aprovada', notes: nota });
}

export async function desligar(projeto: string, id: string) {
  await deleteEdge(projeto, id);
}
