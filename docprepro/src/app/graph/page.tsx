'use client'

import { useEffect, useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import TopBar from "@/components/TopBar";

const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), { ssr: false });

const INITIAL_DATA = {
  nodes: [
    { id: 'Dictatorship', group: 1, val: 20 },
    { id: 'AI-5', group: 2, val: 10 },
    { id: 'Censorship', group: 2, val: 10 },
    { id: 'Press', group: 3, val: 5 },
    { id: 'Exile', group: 3, val: 5 },
    { id: 'Interviewee X', group: 4, val: 8 },
  ],
  links: [
    { source: 'Dictatorship', target: 'AI-5' },
    { source: 'Dictatorship', target: 'Exile' },
    { source: 'AI-5', target: 'Censorship' },
    { source: 'Censorship', target: 'Press' },
    { source: 'Press', target: 'Interviewee X' },
  ]
};

const STORAGE_KEY = 'docprepro-graph-data';

export default function GraphPage() {
  const [mounted, setMounted] = useState(false);
  const [graphData, setGraphData] = useState<{nodes: any[], links: any[]}>(INITIAL_DATA);
  const [newNodeName, setNewNodeName] = useState('');
  const [linkSource, setLinkSource] = useState('');
  const [linkTarget, setLinkTarget] = useState('');
  const fgRef = useRef<any>(null);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setGraphData(JSON.parse(saved));
      } catch(e) {
        console.error('Failed to parse graph data', e);
      }
    }
  }, []);

  const saveGraph = (newData: {nodes: any[], links: any[]}) => {
    setGraphData(newData);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
  };

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeName.trim()) return;

    const newNode = { id: newNodeName.trim(), group: Math.floor(Math.random() * 4) + 1, val: 10 };
    if (graphData.nodes.some(n => n.id === newNode.id)) return; // prevent dupes

    saveGraph({
      nodes: [...graphData.nodes, newNode],
      links: graphData.links
    });
    setNewNodeName('');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkSource.trim() || !linkTarget.trim()) return;

    // Ensure both nodes exist
    const sourceExists = graphData.nodes.find(n => n.id === linkSource.trim());
    const targetExists = graphData.nodes.find(n => n.id === linkTarget.trim());

    if (sourceExists && targetExists) {
        saveGraph({
        nodes: graphData.nodes,
        links: [...graphData.links, { source: linkSource.trim(), target: linkTarget.trim() }]
        });
    }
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

  return (
    <>
      <TopBar title="3D Knowledge Graph" />
      <div className="w-full h-full relative bg-[#0e0e0e] flex">
        <div className="flex-1 relative">
            {mounted && (
            <ForceGraph3D
                ref={fgRef}
                graphData={graphData}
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

            <div className="absolute left-4 top-4 bg-[#1a1a1a]/80 backdrop-blur-md border border-[#262626] rounded p-4 pointer-events-none">
            <h3 className="text-[#ffb000] text-xs font-mono mb-2">CLUSTERS</h3>
            <ul className="text-sm space-y-1 text-[#b4b5b5]">
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#ffb000] mr-2"></span>Type 1</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#00d0fe] mr-2"></span>Type 2</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#ffb4ab] mr-2"></span>Type 3</li>
                <li><span className="inline-block w-2 h-2 rounded-full bg-[#c6c6c7] mr-2"></span>Type 4</li>
            </ul>
            <p className="mt-4 text-xs font-mono text-[#524533]">Nodes: {graphData.nodes.length}</p>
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
                <button type="submit" className="w-full bg-[#262626] hover:border-[#ffb000] border border-transparent text-[#e5e2e1] py-2 rounded text-sm transition-colors">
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
                <button type="submit" className="w-full bg-[#262626] hover:border-[#ffb000] border border-transparent text-[#e5e2e1] py-2 rounded text-sm transition-colors">
                    Link Nodes
                </button>
            </form>

            <div className="mt-8 pt-4 border-t border-[#262626]">
                <button
                  onClick={() => {
                      if(confirm('Reset graph to default?')) {
                          saveGraph(INITIAL_DATA);
                      }
                  }}
                  className="text-xs text-[#ffb4ab] hover:underline font-mono">
                  [ Reset Graph ]
                </button>
            </div>
        </div>
      </div>
    </>
  )
}
