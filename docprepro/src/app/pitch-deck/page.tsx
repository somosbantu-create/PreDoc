'use client'

import { useState } from 'react';
import TopBar from "@/components/TopBar";

export default function PitchDeckPage() {
  const [loading, setLoading] = useState(false);
  const [deckGenerated, setDeckGenerated] = useState(false);
  const [slideData, setSlideData] = useState<any>({});

  const handleGenerate = async () => {
      setLoading(true);
      // Simulate fetching from Knowledge Graph Clusters and generating via AI
      setTimeout(() => {
          setSlideData({
              title: "The Exile's Shadow",
              vision: "Director's Vision: A visceral exploration of memory and displacement, utilizing harsh lighting and archival overlays to bridge the past and present.",
              contextSlide: "Based on 3 historical nodes from the Knowledge Graph. Focus: Political Persecution (1968).",
              characterSlide: "Based on 2 character nodes. Protagonist: Interviewee X. Theme: Exile in Uruguay."
          });
          setDeckGenerated(true);
          setLoading(false);
      }, 1500);
  };

  return (
    <>
      <TopBar title="Pitch Deck Generator" />
      <div className="flex h-full bg-[#0e0e0e] text-[#e5e2e1]">

        {/* Main Editor */}
        <div className="flex-1 p-12 overflow-y-auto flex flex-col items-center justify-center relative">

          {!deckGenerated ? (
              <div className="flex flex-col items-center">
                  <p className="text-[#b4b5b5] mb-4 max-w-md text-center">
                      The AI will analyze clusters from your Knowledge Graph to generate a cohesive Pitch Deck structure automatically.
                  </p>
                  <button
                      onClick={handleGenerate}
                      disabled={loading}
                      className="bg-[#ffb000] text-[#0d0d0d] font-bold px-6 py-3 rounded hover:bg-[#ffba43] transition-colors disabled:opacity-50"
                  >
                      {loading ? 'Analyzing Graph...' : 'Generate from Graph Clusters'}
                  </button>
              </div>
          ) : (
             <div className="w-[800px] space-y-8">
                {/* Slide 1 */}
                <div className="aspect-video bg-[#131313] border border-[#262626] shadow-2xl relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent z-10"></div>
                    <img src="https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=2059&auto=format&fit=crop" className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-luminosity" alt="Background" />

                    <div className="absolute inset-0 z-20 p-12 flex flex-col justify-end">
                        <h1 className="font-geist text-5xl font-bold mb-4 tracking-tight">{slideData.title}</h1>
                        <p className="text-xl text-white/80 max-w-2xl font-light">
                        {slideData.vision}
                        </p>
                    </div>

                    <div className="absolute top-4 left-4 z-20 font-mono text-[10px] text-[#ffba43] tracking-widest">FRAME 01 // TITLE</div>
                </div>

                {/* Slide 2 */}
                <div className="aspect-video bg-[#131313] border border-[#262626] shadow-2xl relative p-12 flex flex-col justify-center">
                    <h2 className="text-3xl font-bold text-[#ffb000] mb-6">Historical Context</h2>
                    <p className="text-lg text-[#e5e2e1] leading-relaxed">{slideData.contextSlide}</p>
                    <div className="absolute top-4 left-4 font-mono text-[10px] text-[#ffba43] tracking-widest">FRAME 02 // CONTEXT (AUTO-GENERATED FROM GRAPH)</div>
                </div>

                {/* Slide 3 */}
                <div className="aspect-video bg-[#131313] border border-[#262626] shadow-2xl relative p-12 flex flex-col justify-center">
                    <h2 className="text-3xl font-bold text-[#00d0fe] mb-6">Protagonist</h2>
                    <p className="text-lg text-[#e5e2e1] leading-relaxed">{slideData.characterSlide}</p>
                    <div className="absolute top-4 left-4 font-mono text-[10px] text-[#00d0fe] tracking-widest">FRAME 03 // CHARACTERS (AUTO-GENERATED FROM GRAPH)</div>
                </div>
             </div>
          )}

          {/* AI Assistant Floating Widget */}
          {deckGenerated && (
             <div className="fixed bottom-12 w-[600px] bg-[#1a1a1a]/90 backdrop-blur border border-[#ffb000]/30 rounded-lg shadow-2xl p-4 z-50">
                <div className="flex items-center space-x-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-[#ffb000] animate-pulse"></div>
                    <h4 className="text-xs font-mono text-[#ffba43]">AI NARRATIVE ASSISTANT</h4>
                </div>
                <p className="text-sm text-[#b4b5b5] mb-3">Slide structure generated successfully based on Graph Clusters. Consider adding visual assets from the Moodboard to Slide 2.</p>
                <button
                  onClick={() => { setDeckGenerated(false); setSlideData({}); }}
                  className="bg-[#262626] hover:bg-[#353534] text-xs px-3 py-1.5 rounded transition-colors"
                >
                  Regenerate
                </button>
             </div>
          )}

        </div>

      </div>
    </>
  );
}
