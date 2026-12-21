'use client'

import { useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import TopBar from "@/components/TopBar";
import { useGraphData } from "@/hooks/useGraphData";
import { useActiveProject } from "@/hooks/useActiveProject";

const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), { ssr: false });

export default function GraphPage() {
  const { activeProject } = useActiveProject();
  const { data, loading, error, addNode, addEdge } = useGraphData(activeProject?.slug);
  const [newNodeName, setNewNodeName] = useState('');
  const [linkSource, setLinkSource] = useState('');
  const [linkTarget, setLinkTarget] = useState('');
  const fgRef = useRef<any>(null);

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeName.trim() || !activeProject) return;
    addNode(newNodeName.trim());
    setNewNodeName('');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkSource.trim() || !linkTarget.trim() || !activeProject) return;
    addEdge(linkSource.trim(), linkTarget.trim());
    setLinkSource('');
    setLinkTarget('');
  };

  const handleNodeClick = useCallback((node: any) => {
    if (fgRef.current) {
        // Aim at node from outside it
        const distance = 40;
        const distRatio = 1 + distance/Math.hypot(node.x, node.y, node.z);
        fgRef.current.cameraPosition(
          { x: node.x * distRatio, y: node.y * distRatio, z: node.z * distRatio }, // new position
          node, // lookAt ({ x, y, z })
          3000  // ms transition duration
        );
    }
  }, [fgRef]);

  // NOTA PARA O KOMBAI:
  // Você pode substituir todo o JSX abaixo pelo código gerado pelo Kombai.
  // Apenas conecte os botões nas funções: handleAddNode, handleAddLink e leia de 'data'.

  return (
    <>
      <TopBar title="3D Knowledge Graph" />
      <div className="w-full h-full relative bg-[#0e0e0e] flex">
        <div className="flex-1 relative">
            {!loading && data.nodes.length > 0 && (
            <ForceGraph3D
                ref={fgRef}
                graphData={data}
                nodeLabel="id"
                nodeColor={(node: any) => {
                const colors = ['#ffb000', '#00d0fe', '#ffb4ab', '#c6c6c7'];
                return colors[(node.group % colors.length)] || '#e5e2e1';
                }}
                backgroundColor="#0e0e0e"
                linkColor={() => '#262626'}
                linkWidth={1}
                nodeResolution={16}
                onNodeClick={handleNodeClick}
            />
            )}

            {loading && (
              <div className="absolute inset-0 flex items-center justify-center">
                 <span className="text-[#ffb000] font-mono text-xs">Carregando grafo...</span>
              </div>
            )}

            {!loading && !activeProject && (
              <div className="absolute inset-0 flex items-center justify-center">
                 <span className="text-[#ffb4ab] font-mono text-xs">Selecione ou crie um projeto no topo da tela.</span>
              </div>
            )}

            {!loading && activeProject && data.nodes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center">
                 <span className="text-[#524533] font-mono text-xs">Nenhum nó ainda. Ingira fontes em /docs ou adicione manualmente.</span>
              </div>
            )}

            {error && (
              <div className="absolute bottom-4 left-4 bg-[#1a1a1a]/90 border border-[#ffb4ab] rounded p-2">
                 <span className="text-[#ffb4ab] font-mono text-xs">{error}</span>
              </div>
            )}

            <div className="absolute left-4 top-4 bg-[#1a1a1a]/80 backdrop-blur-md border border-[#262626] rounded p-4 pointer-events-none">
            <h3 className="text-[#ffb000] text-xs font-mono mb-2">CLUSTERS</h3>
            <ul className="text-sm space-y-1 text-[#b4b5b5]">
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#ffb000] mr-2"></span>Type 1</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#00d0fe] mr-2"></span>Type 2</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#ffb4ab] mr-2"></span>Type 3</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#c6c6c7] mr-2"></span>Type 4</li>
            </ul>
            <p className="mt-4 text-xs font-mono text-[#524533]">Nodes: {data.nodes.length}</p>
            </div>
        </div>

        {/* Editor Sidebar */}
        <div className="w-80 bg-[#131313] border-l border-[#262626] flex flex-col p-4 space-y-6 z-10 overflow-y-auto">
            <h3 className="font-semibold text-sm text-[#e5e2e1]">Graph Editor</h3>

            <form onSubmit={handleAddNode} className="space-y-2">
                <h4 className="text-xs font-mono text-[#ffb000]">ADD NODE</h4>
                <input
                    type="text"
                    value={newNodeName}
                    onChange={e => setNewNodeName(e.target.value)}
                    placeholder="Entity Name"
                    className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
                />
                <button type="submit" disabled={loading || !activeProject} className="w-full bg-[#262626] hover:border-[#ffb000] border border-transparent text-[#e5e2e1] py-2 rounded text-sm transition-colors disabled:opacity-50">
                    Add Node
                </button>
            </form>

            <form onSubmit={handleAddLink} className="space-y-2">
                <h4 className="text-xs font-mono text-[#ffb000]">ADD RELATIONSHIP</h4>
                <input
                    type="text"
                    value={linkSource}
                    onChange={e => setLinkSource(e.target.value)}
                    placeholder="Source Node"
                    className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
                />
                <input
                    type="text"
                    value={linkTarget}
                    onChange={e => setLinkTarget(e.target.value)}
                    placeholder="Target Node"
                    className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
                />
                <button type="submit" disabled={loading} className="w-full bg-[#262626] hover:border-[#ffb000] border border-transparent text-[#e5e2e1] py-2 rounded text-sm transition-colors disabled:opacity-50">
                    Link Nodes
                </button>
            </form>

            <div className="mt-8 pt-4 border-t border-[#262626]">
                <p className="text-xs text-[#524533] font-mono">
                  Armazenamento local · {activeProject ? activeProject.title : 'sem projeto ativo'}
                </p>
            </div>
        </div>
      </div>
    </>
  )
}
