import TopBar from "@/components/TopBar";

export default function TimelinePage() {
  return (
    <>
      <TopBar title="Timeline" />
      <div className="flex h-full bg-[#0e0e0e] text-[#e5e2e1]">
        {/* Main Timeline Area */}
        <div className="flex-1 flex flex-col border-r border-[#262626]">
          {/* Toolbar */}
          <div className="h-12 border-b border-[#262626] bg-[#131313] flex items-center px-4 space-x-4 text-sm text-[#b4b5b5]">
             <span className="hover:text-[#ffb000] cursor-pointer">Select (V)</span>
             <span className="hover:text-[#ffb000] cursor-pointer">Razor (C)</span>
             <span className="hover:text-[#ffb000] cursor-pointer">Slip (Y)</span>
             <div className="flex-1"></div>
             <span className="font-mono text-[#ffb000]">00:04:12:15</span>
          </div>

          {/* Tracks Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2 relative">
             {/* Playhead line mock */}
             <div className="absolute left-1/3 top-0 bottom-0 w-px bg-[#ffb000] z-10"></div>

             <Track label="V2" />
             <Track label="V1" clips={[{w: 'w-1/4', bg: 'bg-[#2a2a2a]'}, {w: 'w-1/3', bg: 'bg-[#262626] border border-[#ffb000]'}]} />
             <div className="h-4"></div> {/* Divider */}
             <Track label="A1" isAudio />
             <Track label="A2" isAudio clips={[{w: 'w-1/2', bg: 'bg-[#1a1a1a]'}]} />

             <div className="mt-8">
               <h4 className="text-xs font-mono text-[#ffba43] mb-2 uppercase">Transcription Sync</h4>
               <Track label="TXT" clips={[{w: 'w-1/4', bg: 'bg-[#353534]', text: 'So when the AI-5 hit...'}, {w: 'w-1/3', bg: 'bg-[#353534]', text: 'we had to leave immediately.'}]} />
             </div>
          </div>
        </div>

        {/* Clip Inspector */}
        <div className="w-80 bg-[#131313] flex flex-col">
          <div className="p-4 border-b border-[#262626]">
            <h3 className="font-semibold text-sm">Clip Inspector</h3>
            <p className="text-xs text-[#b4b5b5] font-mono mt-1">C001_Scene_04.mov</p>
          </div>
          <div className="p-4 space-y-6 flex-1 overflow-y-auto text-sm">

            <section>
              <h4 className="text-xs font-mono text-[#ffb000] mb-3">METADATA</h4>
              <div className="grid grid-cols-2 gap-2 text-[#b4b5b5]">
                <span>Duration</span><span className="text-[#e5e2e1] text-right font-mono">02:14</span>
                <span>Resolution</span><span className="text-[#e5e2e1] text-right font-mono">4K</span>
                <span>FPS</span><span className="text-[#e5e2e1] text-right font-mono">24.00</span>
              </div>
            </section>

            <section>
              <h4 className="text-xs font-mono text-[#ffb000] mb-3">TRANSFORM</h4>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-1 text-[#b4b5b5]"><span>Opacity</span><span className="font-mono">100%</span></div>
                  <div className="h-1 bg-[#262626] rounded overflow-hidden"><div className="h-full bg-[#ffb000] w-full"></div></div>
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-[#b4b5b5]"><span>Scale</span><span className="font-mono">1.0</span></div>
                  <div className="h-1 bg-[#262626] rounded overflow-hidden"><div className="h-full bg-[#ffb000] w-1/2"></div></div>
                </div>
              </div>
            </section>

            <section>
              <h4 className="text-xs font-mono text-[#ffb000] mb-3">AI INSIGHTS</h4>
              <div className="bg-[#1a1a1a] border border-[#262626] p-3 rounded">
                <p className="text-[#b4b5b5]">Detected: Interior, Low Light, Protagonist</p>
              </div>
            </section>

          </div>
        </div>
      </div>
    </>
  );
}

function Track({ label, isAudio = false, clips = [] }: { label: string, isAudio?: boolean, clips?: any[] }) {
  return (
    <div className="flex items-center h-16 bg-[#1a1a1a] border border-[#262626] rounded group relative">
       <div className="w-12 h-full border-r border-[#262626] flex items-center justify-center font-mono text-xs text-[#524533] group-hover:text-[#ffba43]">
         {label}
       </div>
       <div className="flex-1 h-full relative flex items-center px-2 space-x-1">
          {clips.map((c, i) => (
             <div key={i} className={`${c.w} h-12 rounded ${c.bg} flex items-center px-2 overflow-hidden`}>
                {isAudio ? (
                  <div className="w-full flex items-center space-x-1 opacity-50"><div className="h-4 w-1 bg-white"></div><div className="h-8 w-1 bg-white"></div><div className="h-3 w-1 bg-white"></div></div>
                ) : (
                  <span className="text-[10px] text-white/70 truncate">{c.text || 'Clip Data'}</span>
                )}
             </div>
          ))}
       </div>
    </div>
  )
}
