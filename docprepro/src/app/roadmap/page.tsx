import TopBar from "@/components/TopBar";

export default function RoadmapPage() {
  return (
    <>
      <TopBar title="Roadmap" />
      <div className="p-8 h-full overflow-y-auto bg-[#0e0e0e] text-[#e5e2e1]">

        <h2 className="text-2xl font-semibold mb-6">Product Roadmap</h2>

        <div className="space-y-8">
           <section className="bg-[#131313] border border-[#ffb000] rounded-lg p-6">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-medium text-[#ffb000]">Phase 1 - MVP</h3>
                 <span className="bg-[#ffba43] text-black px-2 py-1 rounded text-xs font-bold">CURRENT</span>
              </div>
              <ul className="list-disc list-inside space-y-2 text-[#b4b5b5] ml-4">
                 <li>Auth + Projects</li>
                 <li>Canvas Infinito (Tldraw)</li>
                 <li>Knowledge Graph 2D/3D (Local Storage MVP)</li>
                 <li>Pesquisa básica (Archive.org)</li>
              </ul>
           </section>

           <section className="bg-[#131313] border border-[#262626] rounded-lg p-6 opacity-70 hover:opacity-100 transition-opacity">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-medium text-[#e5e2e1]">Phase 2 - Differentiation</h3>
                 <span className="bg-[#262626] text-[#b4b5b5] px-2 py-1 rounded text-xs font-bold">Q3 2026</span>
              </div>
              <ul className="list-disc list-inside space-y-2 text-[#b4b5b5] ml-4">
                 <li>Geração de imagens (Flux)</li>
                 <li>Cloud Database Sync (Supabase)</li>
                 <li>Transcrição automática</li>
                 <li>Timeline histórica interativa</li>
              </ul>
           </section>

           <section className="bg-[#131313] border border-[#262626] rounded-lg p-6 opacity-70 hover:opacity-100 transition-opacity">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-medium text-[#e5e2e1]">Phase 3 - Intelligence</h3>
                 <span className="bg-[#262626] text-[#b4b5b5] px-2 py-1 rounded text-xs font-bold">Q4 2026</span>
              </div>
              <ul className="list-disc list-inside space-y-2 text-[#b4b5b5] ml-4">
                 <li>Archive Discovery Agent</li>
                 <li>Fact-checking automático</li>
                 <li>Sugestões de estrutura narrativa</li>
              </ul>
           </section>
        </div>
      </div>
    </>
  );
}
