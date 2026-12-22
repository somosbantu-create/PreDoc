'use client'

import { useState } from 'react';
import TopBar from "@/components/TopBar";
import { useActiveProject } from '@/hooks/useActiveProject';

export default function DocsPage() {
  const { activeProject } = useActiveProject();

  const [url, setUrl] = useState('');
  const [sourceType, setSourceType] = useState('youtube');
  const [status, setStatus] = useState('');
  const [notaTitulo, setNotaTitulo] = useState('');
  const [notaTexto, setNotaTexto] = useState('');
  const [notaSensivel, setNotaSensivel] = useState(false);
  const [pdf, setPdf] = useState<File | null>(null);

  const [prompt, setPrompt] = useState('');
  const [template, setTemplate] = useState('roteiro');
  const [generatedDoc, setGeneratedDoc] = useState('');
  const [ragStatus, setRagStatus] = useState('');
  const [ragSources, setRagSources] = useState<{ title: string; source_url: string | null; similarity: number }[]>([]);

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) {
      setStatus('Selecione um projeto antes de coletar.');
      return;
    }
    setStatus('Coletando...');
    try {
      const endpoint = sourceType === 'youtube' ? '/api/youtube'
                     : sourceType === 'web' ? '/api/scrape'
                     : sourceType === 'nota' ? '/api/nota'
                     : '/api/academic';

      const payload = sourceType === 'academic'
        ? { project: activeProject.slug, query: url }
        : sourceType === 'nota'
          ? { project: activeProject.slug, titulo: notaTitulo, texto: notaTexto, source_url: url, sensivel: notaSensivel }
          : { project: activeProject.slug, url };

      let res: Response;
      if (sourceType === 'pdf') {
        if (!pdf) {
          setStatus('Escolha o arquivo PDF.');
          return;
        }
        const form = new FormData();
        form.set('project', activeProject.slug);
        form.set('arquivo', pdf);
        form.set('sensivel', String(notaSensivel));
        res = await fetch('/api/pdf', { method: 'POST', body: form });
      } else {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      const data = await res.json();

      if (data.success) {
        const semBusca =
          data.indexada === false
            ? ' O motor de busca está desligado: a fonte foi salva e entra na busca sozinha quando ele voltar.'
            : '';
        setStatus(
          (data.paginas
            ? `Salvo: ${data.document.title} (${data.paginas} páginas). A busca por trechos fica pronta em instantes; livros levam alguns minutos.`
            : `Salvo: ${data.document?.title || data.documents?.length + ' artigos'}`) + semBusca
        );
        setPdf(null);
        setUrl('');
        setNotaTitulo('');
        setNotaTexto('');
      } else {
        setStatus(`Erro: ${data.error}`);
      }
    } catch (err) {
      setStatus('Erro de conexão.');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) {
      setRagStatus('Selecione um projeto antes de gerar.');
      return;
    }
    setRagStatus('Gerando...');
    setRagSources([]);
    try {
      const isRealRag = template === 'analysis';
      const body = isRealRag
        ? { project: activeProject.slug, query: prompt }
        : { project: activeProject.slug, prompt, templateType: template };

      const res = await fetch('/api/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();

      if (data.success) {
        if (isRealRag) {
          setGeneratedDoc(data.answer);
          setRagSources(data.sources || []);
          const v = data.verificacao;
          const conferencia = !v ? '' : v.semCitacao
            ? ' Atenção: a resposta não citou nenhuma fonte.'
            : v.problemas
              ? ` Atenção: ${v.problemas} citação(ões) não conferem com as fontes. Não use sem checar.`
              : v.semTrecho
                ? ` ${v.semTrecho} citação(ões) sem trecho literal: confira o que foi afirmado.`
                : ` ${v.citacoes.length} citação(ões) conferidas nas fontes.`;
          setRagStatus((data.sources?.length ? `${data.sources.length} fonte(s) consultada(s).` : 'Pronto.') + conferencia);
        } else {
          setGeneratedDoc(data.result);
          setRagStatus(`Sucesso! Fontes usadas: ${data.sources_used.join(', ') || 'nenhuma'}`);
        }
      } else {
        setRagStatus(`Erro: ${data.error}`);
      }
    } catch (err) {
      setRagStatus('Erro de conexão.');
    }
  };

  return (
    <>
      <TopBar title="Fontes e busca" />
      <div className="flex h-full bg-[#0e0e0e] text-[#e5e2e1] overflow-hidden">

        {/* Left Column: Data Collection (Phase 2) */}
        <div className="w-1/3 border-r border-[#262626] p-6 flex flex-col bg-[#131313]">
          <h2 className="text-[#ffb000] font-mono text-sm mb-6 border-b border-[#262626] pb-2">MOTOR DE COLETA</h2>

          {!activeProject && (
            <p className="text-xs font-mono text-[#ffb4ab] mb-4">Selecione ou crie um projeto no topo da tela.</p>
          )}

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
                 <option value="nota">Nota ou texto colado (campo, livro, transcrição)</option>
                 <option value="pdf">Arquivo PDF (livro, artigo, edital)</option>
               </select>
             </div>

             {sourceType === 'nota' && (
               <>
                 <div>
                   <label className="text-xs text-[#b4b5b5] font-mono block mb-1">TÍTULO</label>
                   <input
                     type="text"
                     value={notaTitulo}
                     onChange={(e) => setNotaTitulo(e.target.value)}
                     placeholder="Ex: Anotações da visita ao sindicato"
                     className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
                   />
                 </div>
                 <div>
                   <label className="text-xs text-[#b4b5b5] font-mono block mb-1">TEXTO</label>
                   <textarea
                     value={notaTexto}
                     onChange={(e) => setNotaTexto(e.target.value)}
                     className="w-full h-40 bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
                   />
                 </div>
                 <label className="flex items-center gap-2 text-xs font-mono text-[#b4b5b5]">
                   <input type="checkbox" checked={notaSensivel} onChange={(e) => setNotaSensivel(e.target.checked)} />
                   Sensível: só modelos locais leem
                 </label>
               </>
             )}

             {sourceType === 'pdf' && (
               <>
                 <div>
                   <label className="text-xs text-[#b4b5b5] font-mono block mb-1">ARQUIVO PDF</label>
                   <input
                     type="file"
                     accept="application/pdf,.pdf"
                     onChange={(e) => setPdf(e.target.files?.[0] ?? null)}
                     className="w-full text-xs text-[#b4b5b5] file:mr-3 file:rounded file:border-0 file:bg-[#262626] file:px-3 file:py-2 file:text-[#e5e2e1]"
                   />
                   <p className="text-xs text-[#7a7a7a] mt-1">O arquivo vai para a pasta 0_DOC do projeto e o texto vira fonte pesquisável.</p>
                 </div>
                 <label className="flex items-center gap-2 text-xs text-[#b4b5b5]">
                   <input type="checkbox" checked={notaSensivel} onChange={(e) => setNotaSensivel(e.target.checked)} />
                   Conteúdo sensível (só motores locais)
                 </label>
               </>
             )}

             {sourceType !== 'pdf' && (
             <div>
               <label className="text-xs text-[#b4b5b5] font-mono block mb-1">
                 {sourceType === 'academic' ? 'TERMO DE BUSCA' : sourceType === 'nota' ? 'ORIGEM (opcional: link ou referência)' : 'URL DA FONTE'}
               </label>
               <input
                 type="text"
                 value={url}
                 onChange={(e) => setUrl(e.target.value)}
                 placeholder={sourceType === 'academic' ? 'Ex: ditadura militar brasil' : 'https://...'}
                 className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
               />
             </div>
             )}

             <button type="submit" disabled={!activeProject} className="w-full bg-[#ffb000] text-[#0d0d0d] font-semibold py-2 rounded text-sm transition-colors hover:bg-[#ffba43] disabled:opacity-40">
               Coletar e Salvar (AutoLink)
             </button>

             {status && <p className="text-xs font-mono mt-2 text-[#00d0fe]">{status}</p>}
          </form>
        </div>

        {/* Right Column: AI Generation (Phase 3) */}
        <div className="flex-1 p-6 flex flex-col">
          <h2 className="text-[#ffb000] font-mono text-sm mb-6 border-b border-[#262626] pb-2">ORQUESTRADOR DE IA</h2>

          <form onSubmit={handleGenerate} className="flex space-x-4 mb-6">
             <div className="flex-1">
               <input
                 type="text"
                 value={prompt}
                 onChange={(e) => setPrompt(e.target.value)}
                 placeholder={template === 'analysis' ? 'Pergunte algo sobre as fontes coletadas...' : 'Instruções adicionais para a IA...'}
                 className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
               />
             </div>
             <div className="w-48">
               <select
                 value={template}
                 onChange={(e) => setTemplate(e.target.value)}
                 className="w-full bg-[#1a1a1a] border border-[#262626] rounded text-sm p-2 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
               >
                 <option value="roteiro">Roteiro (Export de Prompt)</option>
                 <option value="pitch-deck">Pitch Deck (Export de Prompt)</option>
                 <option value="analysis">Análise Livre (RAG real)</option>
               </select>
             </div>
             <button type="submit" disabled={!activeProject} className="bg-[#262626] hover:border-[#ffb000] border border-transparent text-[#e5e2e1] px-4 py-2 rounded text-sm transition-colors disabled:opacity-40">
               Gerar
             </button>
          </form>

          {ragStatus && <p className="text-xs font-mono mb-4 text-[#ffb4ab]">{ragStatus}</p>}

          {ragSources.length > 0 && (
            <div className="mb-4 text-xs font-mono text-[#b4b5b5] space-y-1">
              {ragSources.map((s, i) => (
                <div key={i}>
                  [Fonte {i + 1}] {s.title} {s.source_url ? `— ${s.source_url}` : ''} (sim: {s.similarity.toFixed(2)})
                </div>
              ))}
            </div>
          )}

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
