'use client'

import { Tldraw } from 'tldraw'
import 'tldraw/tldraw.css'
import TopBar from "@/components/TopBar";

export default function CanvasPage() {
  return (
    <>
      <TopBar title="Moodboard & Canvas" />
      <div className="w-full h-full relative" style={{ zIndex: 0 }}>
        <Tldraw persistenceKey="docprepro-canvas" />

        <div className="absolute right-4 top-4 w-80 bg-[#1a1a1a] border border-[#262626] rounded-md shadow-2xl overflow-hidden z-50">
           <div className="p-3 border-b border-[#262626] bg-[#201f1f]">
             <h3 className="text-sm font-semibold text-[#ffb000] font-mono">AI ASSISTANT</h3>
           </div>
           <div className="p-4 space-y-4">
             <div>
               <label className="text-xs text-[#b4b5b5] font-mono block mb-1">PROMPT</label>
               <textarea
                 className="w-full bg-[#131313] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
                 rows={3}
                 defaultValue="Flux/SDXL Prompt: Paleta dessaturada, iluminação dura, referência: Shoah"
               />
             </div>
             <button className="w-full bg-[#262626] border border-[#262626] hover:border-[#ffb000] text-[#e5e2e1] hover:text-[#ffb000] py-2 rounded text-sm transition-colors">
               Generate Variation
             </button>
           </div>
        </div>
      </div>
    </>
  )
}
