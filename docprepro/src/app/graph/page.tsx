'use client'

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import TopBar from "@/components/TopBar";

// Force graph needs to be dynamically imported with SSR disabled
const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), { ssr: false });

const dummyData = {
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

export default function GraphPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <>
      <TopBar title="3D Knowledge Graph" />
      <div className="w-full h-full relative bg-[#0e0e0e]">
        {mounted && (
          <ForceGraph3D
            graphData={dummyData}
            nodeLabel="id"
            nodeColor={(node: any) => {
               // Map groups to cinematic colors
               const colors = ['#ffb000', '#00d0fe', '#ffb4ab', '#c6c6c7'];
               return colors[(node.group % colors.length) - 1] || '#e5e2e1';
            }}
            backgroundColor="#0e0e0e"
            linkColor={() => '#262626'}
            linkWidth={1}
            nodeResolution={16}
          />
        )}

        <div className="absolute left-4 top-4 bg-[#1a1a1a]/80 backdrop-blur-md border border-[#262626] rounded p-4 pointer-events-none">
          <h3 className="text-[#ffb000] text-xs font-mono mb-2">CLUSTERS</h3>
          <ul className="text-sm space-y-1 text-[#b4b5b5]">
            <li><span className="inline-block w-2 h-2 rounded-full bg-[#ffb000] mr-2"></span>Context (2)</li>
            <li><span className="inline-block w-2 h-2 rounded-full bg-[#00d0fe] mr-2"></span>Events (2)</li>
            <li><span className="inline-block w-2 h-2 rounded-full bg-[#c6c6c7] mr-2"></span>People (1)</li>
          </ul>
        </div>
      </div>
    </>
  )
}
