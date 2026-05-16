'use client'

import { useState } from 'react';
import TopBar from "@/components/TopBar";

export default function DocsPage() {
  const [url, setUrl] = useState('');
  const [sourceType, setSourceType] = useState('youtube');
  const [status, setStatus] = useState('');

  const [prompt, setPrompt] = useState('');
  const [template, setTemplate] = useState('roteiro');
  const [generatedDoc, setGeneratedDoc] = useState('');
  const [ragStatus, setRagStatus] = useState('');

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('Coletando...');
    try {
      const endpoint = sourceType === 'youtube' ? '/api/youtube'
                     : sourceType === 'web' ? '/api/scrape'
                     : '/api/academic';

      const payload = sourceType === 'academic' ? { query: url } : { url };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        setStatus(`Sucesso! Coletado: ${data.document?.title || data.documents?.length + ' papers'}`);
        setUrl('');
      } else {
        setStatus(`Erro: ${data.error}`);
      }
    } catch (err) {
      setStatus('Erro de conexão.');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRagStatus('Gerando...');
    try {
      const res = await fetch('/api/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, templateType: template })
      });
      const data = await res.json();

      if (data.success) {
        setGeneratedDoc(data.result);
        setRagStatus(`Sucesso! Fontes usadas: ${data.sources_used.join(', ')}`);
      } else {
        setRagStatus(`Erro: ${data.error}`);
      }
    } catch (err) {
      setRagStatus('Erro de conexão.');
    }
  };

  return (
    <>
      <TopBar title="Docs & RAG Engine" />
      <div className="flex h-full bg-[#0e0e0e] text-[#e5e2e1] overflow-hidden">

        {/* Left Column: Data Collection (Phase 2) */}
        <div className="w-1/3 border-r border-[#262626] p-6 flex flex-col bg-[#131313]">
          <h2 className="text-[#ffb000] font-mono text-sm mb-6 border-b border-[#262626] pb-2">MOTOR DE COLETA (FASE 2)</h2>

          <form onSubmit={handleCollect} className="space-y-4">
             <div>
               <label className="text-xs text-[#b4b5b5] font-mono block mb-1">TIPO DE FONTE</label>
               <select
                 value={sourceType}
                 onChange={(e) => setSourceType(e.target.value)}
                 className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
               >
                 <option value="youtube">YouTube (Transcrição)</option>
                 <option value="web">Web Scraping (Artigos/Notícias)</option>
                 <option value="academic">Acadêmico (arXiv search)</option>
               </select>
             </div>

             <div>
               <label className="text-xs text-[#b4b5b5] font-mono block mb-1">
                 {sourceType === 'academic' ? 'TERMO DE BUSCA' : 'URL DA FONTE'}
               </label>
               <input
                 type="text"
                 value={url}
                 onChange={(e) => setUrl(e.target.value)}
                 placeholder={sourceType === 'academic' ? 'Ex: ditadura militar brasil' : 'https://...'}
                 className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
               />
             </div>

             <button type="submit" className="w-full bg-[#ffb000] text-[#0d0d0d] font-semibold py-2 rounded text-sm transition-colors hover:bg-[#ffba43]">
               Coletar e Salvar no Supabase
             </button>

             {status && <p className="text-xs font-mono mt-2 text-[#00d0fe]">{status}</p>}
          </form>
        </div>

        {/* Right Column: AI Generation (Phase 3) */}
        <div className="flex-1 p-6 flex flex-col">
          <h2 className="text-[#ffb000] font-mono text-sm mb-6 border-b border-[#262626] pb-2">ORQUESTRADOR DE IA (FASE 3)</h2>

          <form onSubmit={handleGenerate} className="flex space-x-4 mb-6">
             <div className="flex-1">
               <input
                 type="text"
                 value={prompt}
                 onChange={(e) => setPrompt(e.target.value)}
                 placeholder="Instruções adicionais para a IA..."
                 className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
               />
             </div>
             <div className="w-48">
               <select
                 value={template}
                 onChange={(e) => setTemplate(e.target.value)}
                 className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
               >
                 <option value="roteiro">Roteiro (Draft)</option>
                 <option value="pitch-deck">Pitch Deck</option>
                 <option value="analysis">Análise Livre</option>
               </select>
             </div>
             <button type="submit" className="bg-[#262626] hover:border-[#ffb000] border border-transparent text-[#e5e2e1] px-4 py-2 rounded text-sm transition-colors">
               Gerar Documento
             </button>
          </form>

          {ragStatus && <p className="text-xs font-mono mb-4 text-[#ffb4ab]">{ragStatus}</p>}

          <div className="flex-1 bg-[#1a1a1a] border border-[#262626] rounded relative overflow-hidden">
             <div className="absolute top-0 left-0 right-0 bg-[#201f1f] border-b border-[#262626] p-2 flex justify-between items-center">
                <span className="text-xs font-mono text-[#b4b5b5]">EDITOR DE DOCUMENTO</span>
                <button className="text-xs text-[#00d0fe] hover:underline font-mono">Salvar Edições</button>
             </div>
             <textarea
                className="w-full h-full bg-transparent text-[#e5e2e1] p-6 pt-12 resize-none focus:outline-none"
                value={generatedDoc}
                onChange={(e) => setGeneratedDoc(e.target.value)}
                placeholder="O documento gerado aparecerá aqui. Você pode editá-lo livremente."
             />
          </div>
        </div>

      </div>
    </>
  );
}
