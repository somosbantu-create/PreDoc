import TopBar from "@/components/TopBar";

export default function PitchDeckPage() {
  return (
    <>
      <TopBar title="Pitch Deck Generator" />
      <div className="flex h-full bg-[#0e0e0e] text-[#e5e2e1]">

        {/* Main Editor */}
        <div className="flex-1 p-12 overflow-y-auto flex items-center justify-center relative">
          <div className="w-[800px] aspect-video bg-[#131313] border border-[#262626] shadow-2xl relative overflow-hidden group">
             {/* Slide Content */}
             <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent z-10"></div>
             <img src="https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=2059&auto=format&fit=crop" className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-luminosity" alt="Background" />

             <div className="absolute inset-0 z-20 p-12 flex flex-col justify-end">
                <h1 className="font-geist text-5xl font-bold mb-4 tracking-tight">The Exile's Shadow</h1>
                <p className="text-xl text-white/80 max-w-2xl font-light">
                  Director's Vision: A visceral exploration of memory and displacement, utilizing harsh lighting and archival overlays to bridge the past and present.
                </p>
             </div>

             {/* Meta overlay */}
             <div className="absolute top-4 left-4 z-20 font-mono text-[10px] text-[#ffba43] tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
               FRAME 04 // SLIDE 02
             </div>
             <div className="absolute top-4 right-4 z-20 font-mono text-[10px] text-[#ffba43] tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
               ASPECT RATIO: 2.39:1
             </div>
          </div>

          {/* AI Assistant Floating Widget */}
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-[600px] bg-[#1a1a1a]/90 backdrop-blur border border-[#ffb000]/30 rounded-lg shadow-2xl p-4">
             <div className="flex items-center space-x-2 mb-2">
                <div className="w-2 h-2 rounded-full bg-[#ffb000] animate-pulse"></div>
                <h4 className="text-xs font-mono text-[#ffba43]">AI NARRATIVE ASSISTANT</h4>
             </div>
             <p className="text-sm text-[#b4b5b5] mb-3">Based on your moodboard themes (Historical Context, Urban Decay), consider focusing the vision statement on the contrast between the brutalist architecture and the fragile personal narratives.</p>
             <button className="bg-[#262626] hover:bg-[#353534] text-xs px-3 py-1.5 rounded transition-colors">
               Apply Suggestion
             </button>
          </div>
        </div>

        {/* Right Sidebar - Assets */}
        <div className="w-80 bg-[#131313] border-l border-[#262626] flex flex-col">
          <div className="p-4 border-b border-[#262626]">
            <h3 className="font-semibold text-sm">Asset Library</h3>
          </div>
          <div className="p-4 space-y-6 flex-1 overflow-y-auto">
            <section>
              <h4 className="text-xs font-mono text-[#524533] mb-3">MOODBOARD</h4>
              <div className="grid grid-cols-2 gap-2">
                 <div className="aspect-square bg-[#262626] rounded border border-transparent hover:border-[#ffb000] cursor-pointer"></div>
                 <div className="aspect-square bg-[#262626] rounded border border-transparent hover:border-[#ffb000] cursor-pointer"></div>
                 <div className="aspect-square bg-[#262626] rounded border border-transparent hover:border-[#ffb000] cursor-pointer"></div>
                 <div className="aspect-square bg-[#262626] rounded border border-transparent hover:border-[#ffb000] cursor-pointer"></div>
              </div>
            </section>
            <section>
              <h4 className="text-xs font-mono text-[#524533] mb-3">TIMELINE CLIPS</h4>
              <div className="space-y-2">
                 <div className="h-16 bg-[#262626] rounded flex items-center p-2 border border-transparent hover:border-[#ffb000] cursor-pointer">
                    <span className="text-xs font-mono text-[#b4b5b5]">C001_Scene_04</span>
                 </div>
                 <div className="h-16 bg-[#262626] rounded flex items-center p-2 border border-transparent hover:border-[#ffb000] cursor-pointer">
                    <span className="text-xs font-mono text-[#b4b5b5]">A004_Interview</span>
                 </div>
              </div>
            </section>
          </div>
        </div>

      </div>
    </>
  );
}
