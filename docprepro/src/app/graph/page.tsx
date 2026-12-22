'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import TopBar from '@/components/TopBar';
import { useActiveProject } from '@/hooks/useActiveProject';
import Visualizador, { COR_TIPO, NOME_TIPO, type ItemLeve, type Relacao } from '@/components/acervo/Visualizador';
import { campo } from '@/components/ui';

const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), { ssr: false });

type No = ItemLeve & { val: number; x?: number; y?: number; z?: number };
type Visao = '3d' | 'lista';

export default function AcervoPage() {
  const { activeProject } = useActiveProject();
  const projeto = activeProject?.slug;
  const [itens, setItens] = useState<ItemLeve[]>([]);
  const [relacoes, setRelacoes] = useState<Relacao[]>([]);
  const [tiposRelacao, setTiposRelacao] = useState<{ id: string; nome: string }[]>([]);
  const [pasta, setPasta] = useState('');
  const [selecionado, setSelecionado] = useState<string | null>(null);
  // Resultados de assistentes começam escondidos para não poluir o mapa.
  const [ocultos, setOcultos] = useState<Set<string>>(new Set(['assistente']));
  const [busca, setBusca] = useState('');
  const [visao, setVisao] = useState<Visao>('3d');
  const [soAprovadas, setSoAprovadas] = useState(false);
  const [aviso, setAviso] = useState('');
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fgRef = useRef<any>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [tamanho, setTamanho] = useState({ w: 800, h: 600 });
  // Rótulos em texto no 3D; a biblioteca só carrega no navegador.
  const [Sprite, setSprite] = useState<null | (new (t: string) => object & Record<string, unknown>)>(null);
  useEffect(() => {
    import('three-spritetext').then((m) => setSprite(() => m.default as never));
  }, []);
  const ajustouRef = useRef(false);

  useEffect(() => {
    if (!projeto) return;
    let vivo = true;
    fetch(`/api/acervo?project=${encodeURIComponent(projeto)}`)
      .then((r) => r.json())
      .then((r) => {
        if (!vivo || !r.success) return;
        setItens(r.itens);
        setRelacoes(r.relacoes);
        setTiposRelacao(r.tiposRelacao);
        setPasta(r.pastaMidia);
      });
    return () => {
      vivo = false;
    };
  }, [projeto, versao]);

  useEffect(() => {
    // Reenquadra quando o conjunto muda; o enquadramento acontece quando o layout assenta.
    ajustouRef.current = false;
    const fg = fgRef.current;
    if (fg) {
      // Repulsão com alcance curto: itens sem relação não fogem para longe e cabem no enquadramento.
      const carga = fg.d3Force('charge');
      carga?.strength(-90);
      carga?.distanceMax?.(220);
      // Pastas com muitos arquivos precisam de raio para os arquivos não se empilharem.
      (fg.d3Force('link') as { distance?: (d: number) => unknown } | undefined)?.distance?.(55);
      fg.d3ReheatSimulation?.();
    }
    // Com o layout pré-calculado (warmupTicks), dá para enquadrar logo.
    const t = setTimeout(() => {
      // Primeiro enquadramento, ainda com o layout se abrindo; o definitivo vem quando o motor para.
      if (fgRef.current && !ajustouRef.current) fgRef.current.zoomToFit(0, 80);
    }, 1200);
    return () => clearTimeout(t);
  }, [projeto, ocultos, busca, itens.length]);

  // O grafo 3D precisa do tamanho exato da área.
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setTamanho({ w: e.contentRect.width, h: e.contentRect.height }));
    obs.observe(el);
    return () => obs.disconnect();
  }, [visao, selecionado]);

  const contagem = useMemo(() => {
    const c: Record<string, number> = {};
    for (const i of itens) c[i.tipo] = (c[i.tipo] ?? 0) + 1;
    return c;
  }, [itens]);

  const termo = busca.trim().toLowerCase();
  const visiveis = useMemo(
    () =>
      itens.filter(
        (i) => !ocultos.has(i.tipo) && (!termo || i.titulo.toLowerCase().includes(termo) || i.resumo.toLowerCase().includes(termo))
      ),
    [itens, ocultos, termo]
  );

  const dados = useMemo(() => {
    const ids = new Set(visiveis.map((i) => i.id));
    const links = relacoes
      .filter((r) => ids.has(r.origem) && ids.has(r.destino) && (!soAprovadas || r.estado === 'aprovada'))
      .map((r) => ({ ...r, source: r.origem, target: r.destino }));
    const grau: Record<string, number> = {};
    for (const l of links) {
      grau[l.origem] = (grau[l.origem] ?? 0) + 1;
      grau[l.destino] = (grau[l.destino] ?? 0) + 1;
    }
    const nodes: No[] = visiveis.map((i) => ({ ...i, val: Math.min(2 + (grau[i.id] ?? 0) * 2, 12) }));
    return { nodes, links };
  }, [visiveis, relacoes, soAprovadas]);

  const item = itens.find((i) => i.id === selecionado) ?? null;

  const focar = useCallback((no: No) => {
    setSelecionado(no.id);
    if (fgRef.current && no.x !== undefined) {
      const d = 60;
      const r = 1 + d / (Math.hypot(no.x, no.y ?? 0, no.z ?? 0) || 1);
      fgRef.current.cameraPosition({ x: no.x * r, y: (no.y ?? 0) * r, z: (no.z ?? 0) * r }, no, 1200);
    }
  }, []);

  const selecionarPorId = (id: string) => {
    const no = dados.nodes.find((n) => n.id === id);
    if (no) focar(no);
    else setSelecionado(id);
  };

  const enviar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivos = e.target.files;
    if (!projeto || !arquivos?.length) return;
    const form = new FormData();
    form.append('project', projeto);
    for (const a of Array.from(arquivos)) form.append('arquivo', a);
    setAviso(`Enviando ${arquivos.length} arquivo(s)...`);
    const r = await fetch('/api/acervo', { method: 'POST', body: form }).then((x) => x.json());
    setAviso(r.success ? `${r.enviados.length} arquivo(s) na pasta de mídias.` : `Erro: ${r.error}`);
    e.target.value = '';
    recarregar();
  };

  const novoConceito = async () => {
    const titulo = prompt('Nome do conceito (tema, evento, ideia):');
    if (!titulo?.trim() || !projeto) return;
    await fetch('/api/acervo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: projeto, acao: 'conceito', titulo }),
    });
    recarregar();
  };

  if (!activeProject) {
    return (
      <>
        <TopBar title="Grafo e acervo" />
        <p className="p-6 text-xs font-mono text-[#ffb4ab]">Selecione ou crie um projeto no topo da tela.</p>
      </>
    );
  }

  return (
    <>
      <TopBar title="Grafo e acervo" />
      <div className="h-full flex flex-col bg-[#0e0e0e] text-[#e5e2e1] overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-[#262626] bg-[#131313]">
          <input className={`${campo} w-56`} placeholder="Buscar no acervo..." value={busca} onChange={(e) => setBusca(e.target.value)} />
          <div className="flex border border-[#262626] rounded overflow-hidden">
            {(['3d', 'lista'] as Visao[]).map((v) => (
              <button
                key={v}
                onClick={() => setVisao(v)}
                className={`px-3 py-1.5 text-xs font-mono ${visao === v ? 'bg-[#262626] text-[#ffb000]' : 'text-[#b4b5b5]'}`}
              >
                {v === '3d' ? 'Grafo 3D' : 'Lista'}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1 text-xs font-mono text-[#b4b5b5]">
            <input type="checkbox" checked={soAprovadas} onChange={(e) => setSoAprovadas(e.target.checked)} />
            só relações aprovadas
          </label>
          <div className="flex-1" />
          <button onClick={novoConceito} className="text-xs font-mono text-[#b4b5b5] hover:text-[#ffb000] px-2">
            + conceito
          </button>
          <label className="text-xs font-mono bg-[#ffb000] text-[#0d0d0d] px-3 py-1.5 rounded cursor-pointer hover:bg-[#ffba43]">
            + mídias
            <input type="file" multiple className="hidden" onChange={enviar} accept="image/*,audio/*,video/*,.pdf,.txt,.md" />
          </label>
        </div>
        <div className="flex flex-wrap gap-1 px-4 py-2 border-b border-[#262626]">
          {Object.keys(NOME_TIPO)
            .filter((t) => contagem[t])
            .map((t) => {
              const off = ocultos.has(t);
              return (
                <button
                  key={t}
                  onClick={() => {
                    const n = new Set(ocultos);
                    if (off) n.delete(t);
                    else n.add(t);
                    setOcultos(n);
                  }}
                  className={`text-xs font-mono px-2 py-1 rounded border ${off ? 'border-[#262626] text-[#4a4a4a]' : 'border-[#333]'}`}
                  style={off ? undefined : { color: COR_TIPO[t] }}
                >
                  ● {NOME_TIPO[t]} {contagem[t]}
                </button>
              );
            })}
          {aviso && <span className="text-xs font-mono text-[#00d0fe] ml-2 self-center">{aviso}</span>}
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div ref={areaRef} className="flex-1 relative overflow-hidden">
            {visao === '3d' ? (
              dados.nodes.length > 0 ? (
                <ForceGraph3D
                  ref={fgRef}
                  width={tamanho.w}
                  height={tamanho.h}
                  graphData={dados}
                  backgroundColor="#0e0e0e"
                  nodeLabel={(n: object) => `${NOME_TIPO[(n as No).tipo]}: ${(n as No).titulo}`}
                  nodeColor={(n: object) => ((n as No).id === selecionado ? '#ffffff' : COR_TIPO[(n as No).tipo] ?? '#e5e2e1')}
                  nodeVal={(n: object) => (n as No).val}
                  nodeOpacity={0.95}
                  linkColor={(l: object) => ((l as Relacao).estado === 'sugerida' ? '#3a3a3a' : '#8a6a20')}
                  linkWidth={(l: object) => ((l as Relacao).estado === 'sugerida' ? 0.3 : 1.2)}
                  linkLabel={(l: object) => tiposRelacao.find((t) => t.id === (l as Relacao).tipo)?.nome ?? (l as Relacao).tipo}
                  nodeRelSize={6}
                  nodeThreeObjectExtend
                  nodeThreeObject={(n: object) => {
                    if (!Sprite) return undefined as never;
                    const no = n as No;
                    const t = no.titulo.length > 32 ? `${no.titulo.slice(0, 30)}…` : no.titulo;
                    const s = new Sprite(t);
                    Object.assign(s, { color: '#b4b5b5', textHeight: 3.2, fontFace: 'Geist, sans-serif' });
                    (s as unknown as { position: { y: number } }).position.y = -(4 + Math.sqrt(no.val) * 3);
                    return s as never;
                  }}
                  warmupTicks={100}
                  cooldownTime={3000}
                  onEngineStop={() => {
                    if (!ajustouRef.current && fgRef.current) {
                      fgRef.current.zoomToFit(800, 80);
                      ajustouRef.current = true;
                    }
                  }}
                  onNodeClick={(n: object) => focar(n as No)}
                  onBackgroundClick={() => setSelecionado(null)}
                />
              ) : (
                <Vazio pasta={pasta} />
              )
            ) : (
              <Lista itens={visiveis} relacoes={relacoes} selecionado={selecionado} aoSelecionar={setSelecionado} pasta={pasta} />
            )}
            {visao === '3d' && dados.nodes.length > 0 && (
              <p className="absolute left-3 bottom-3 text-xs font-mono text-[#4a4a4a] pointer-events-none">
                {dados.nodes.length} itens · {dados.links.length} relações · arraste para girar, role para aproximar, clique para abrir
              </p>
            )}
          </div>
          {item && projeto && (
            <Visualizador
              key={item.id}
              projeto={projeto}
              item={item}
              itens={itens}
              relacoes={relacoes}
              tiposRelacao={tiposRelacao}
              aoMudar={recarregar}
              aoSelecionar={selecionarPorId}
              aoFechar={() => setSelecionado(null)}
            />
          )}
        </div>
      </div>
    </>
  );
}

function Vazio({ pasta }: { pasta: string }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-8">
      <div className="max-w-md text-sm text-[#b4b5b5] space-y-2">
        <p>O acervo está vazio ou tudo está filtrado.</p>
        <p>Colete fontes em Fontes e busca, cadastre pessoas e locações em Pré-produção, ou envie mídias pelo botão “+ mídias”.</p>
        {pasta && <p className="text-xs font-mono break-all">Arquivos grandes podem ser copiados direto para: {pasta}</p>}
      </div>
    </div>
  );
}

function Lista({
  itens,
  relacoes,
  selecionado,
  aoSelecionar,
  pasta,
}: {
  itens: ItemLeve[];
  relacoes: Relacao[];
  selecionado: string | null;
  aoSelecionar: (id: string) => void;
  pasta: string;
}) {
  if (!itens.length) return <Vazio pasta={pasta} />;
  const grupos = Object.keys(NOME_TIPO).filter((t) => itens.some((i) => i.tipo === t));
  const grau = (id: string) => relacoes.filter((r) => r.origem === id || r.destino === id).length;
  return (
    <div className="h-full overflow-y-auto p-4 space-y-6">
      {grupos.map((t) => (
        <section key={t}>
          <h3 className="text-xs font-mono mb-2" style={{ color: COR_TIPO[t] }}>
            {NOME_TIPO[t].toUpperCase()}
          </h3>
          <ul className="grid grid-cols-1 xl:grid-cols-2 gap-2">
            {itens
              .filter((i) => i.tipo === t)
              .map((i) => (
                <li key={i.id}>
                  <button
                    onClick={() => aoSelecionar(i.id)}
                    className={`w-full text-left p-3 rounded border ${
                      selecionado === i.id ? 'border-[#ffb000] bg-[#1a1a1a]' : 'border-[#262626] hover:border-[#4a4a4a]'
                    }`}
                  >
                    <div className="text-sm truncate">{i.titulo}</div>
                    <div className="text-xs text-[#7a7a7a] truncate">{i.resumo}</div>
                    <div className="text-xs font-mono text-[#4a4a4a] mt-1">{grau(i.id)} relações</div>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
