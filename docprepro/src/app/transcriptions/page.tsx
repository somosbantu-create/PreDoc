import TopBar from "@/components/TopBar";

export default function TranscriptionsPage() {
  return (
    <>
      <TopBar title="Project Alpha - Transcriptions" />
      <div className="flex h-full bg-[#0e0e0e] text-[#e5e2e1]">

        {/* Left Column - Video */}
        <div className="flex-1 border-r border-[#262626] flex flex-col">
          <div className="aspect-video bg-black flex items-center justify-center border-b border-[#262626] relative">
             <div className="text-[#524533] font-mono">[Video Player Component]</div>
             <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                <div className="bg-black/60 backdrop-blur px-4 py-2 rounded text-sm border border-white/10">
                   "We had to leave immediately."
                </div>
             </div>
          </div>
          <div className="p-6 flex-1">
             <h4 className="text-xs font-mono text-[#ffb000] mb-4 uppercase">Sentiment & Insights</h4>
             <div className="h-32 bg-[#131313] border border-[#262626] rounded flex items-end p-2 space-x-1 opacity-70">
                {/* Mock Waveform */}
                <div className="w-1/12 h-1/4 bg-[#524533] rounded-t"></div>
                <div className="w-1/12 h-2/4 bg-[#524533] rounded-t"></div>
                <div className="w-1/12 h-3/4 bg-[#ffba43] rounded-t"></div>
                <div className="w-1/12 h-full bg-[#ffb000] rounded-t"></div>
                <div className="w-1/12 h-2/4 bg-[#524533] rounded-t"></div>
             </div>
             <p className="text-xs text-[#b4b5b5] mt-2 font-mono">Tension Peak at 04:12:15</p>
          </div>
        </div>

        {/* Middle Column - Transcript */}
        <div className="flex-1 border-r border-[#262626] overflow-y-auto p-6 space-y-6">
           <TranscriptEntry speaker="Interviewer" time="04:11:50" text="What happened after the decree was signed?" />
           <TranscriptEntry speaker="John Doe" time="04:12:00" text="It was chaos. Nobody knew what was going on." />
           <TranscriptEntry speaker="John Doe" time="04:12:15" text="So when the AI-5 hit... we had to leave immediately." isActive />
           <TranscriptEntry speaker="John Doe" time="04:12:30" text="We crossed the border into Uruguay that same night." />
        </div>

        {/* Right Column - AI Analysis */}
        <div className="w-80 bg-[#131313] flex flex-col">
          <div className="p-4 border-b border-[#262626] bg-[#201f1f]">
            <h3 className="font-semibold text-sm text-[#00d0fe] font-mono">AI ANALYSIS</h3>
          </div>
          <div className="p-4 space-y-6 flex-1 overflow-y-auto text-sm">
            <section>
              <h4 className="text-xs font-mono text-[#b4b5b5] mb-3 uppercase">Key Themes</h4>
              <div className="flex flex-wrap gap-2">
                <span className="bg-[#1a1a1a] border border-[#262626] px-2 py-1 rounded text-xs">Historical Context</span>
                <span className="bg-[#1a1a1a] border border-[#262626] px-2 py-1 rounded text-xs">Exile</span>
                <span className="bg-[#1a1a1a] border border-[#ffb000] px-2 py-1 rounded text-xs text-[#ffb000]">Political Persecution</span>
              </div>
            </section>

            <section>
              <h4 className="text-xs font-mono text-[#b4b5b5] mb-3 uppercase">Entities Recognized</h4>
              <ul className="space-y-2 text-[#e5e2e1]">
                 <li className="flex justify-between items-center bg-[#1a1a1a] p-2 rounded"><span>AI-5</span> <span className="text-xs text-[#b4b5b5]">Event</span></li>
                 <li className="flex justify-between items-center bg-[#1a1a1a] p-2 rounded"><span>Uruguay</span> <span className="text-xs text-[#b4b5b5]">Location</span></li>
              </ul>
            </section>
          </div>
        </div>

      </div>
    </>
  );
}

function TranscriptEntry({ speaker, time, text, isActive = false }: { speaker: string, time: string, text: string, isActive?: boolean }) {
  return (
    <div className={`p-4 rounded border ${isActive ? 'bg-[#281800] border-[#805600]' : 'border-transparent hover:border-[#262626]'} transition-colors cursor-pointer`}>
      <div className="flex justify-between items-baseline mb-2">
         <span className={`font-semibold ${isActive ? 'text-[#ffb000]' : 'text-[#e5e2e1]'}`}>{speaker}</span>
         <span className="font-mono text-xs text-[#b4b5b5]">{time}</span>
      </div>
      <p className={`text-lg ${isActive ? 'text-[#e5e2e1]' : 'text-[#b4b5b5]'}`}>{text}</p>
    </div>
  )
}
