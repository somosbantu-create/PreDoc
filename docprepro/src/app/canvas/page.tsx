'use client'

import { useCallback, useEffect, useRef, useState } from 'react';
import { Tldraw, type Editor } from 'tldraw';
import 'tldraw/tldraw.css';
import TopBar from "@/components/TopBar";
import { useActiveProject } from "@/hooks/useActiveProject";

const SAVE_DEBOUNCE_MS = 1500;

export default function CanvasPage() {
  const { activeProject } = useActiveProject();
  const editorRef = useRef<Editor | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [syncStatus, setSyncStatus] = useState('');

  const saveSnapshot = useCallback(() => {
    if (!editorRef.current || !activeProject) return;
    const snapshot = editorRef.current.getSnapshot();
    fetch('/api/canvas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: activeProject.slug, snapshot }),
    })
      .then(() => setSyncStatus('Salvo'))
      .catch(() => setSyncStatus('Erro ao salvar'));
  }, [activeProject]);

  const handleMount = useCallback(
    (editor: Editor) => {
      editorRef.current = editor;

      if (activeProject) {
        setSyncStatus('Carregando...');
        fetch(`/api/canvas?project=${encodeURIComponent(activeProject.slug)}`)
          .then((res) => res.json())
          .then((json) => {
            if (json.success && json.data) {
              editor.loadSnapshot(json.data);
            }
            setSyncStatus('Sincronizado');
          })
          .catch(() => setSyncStatus('Erro ao carregar'));
      }

      const cleanup = editor.store.listen(
        () => {
          if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
          saveTimeoutRef.current = setTimeout(saveSnapshot, SAVE_DEBOUNCE_MS);
        },
        { source: 'user', scope: 'document' }
      );

      return () => cleanup();
    },
    [activeProject, saveSnapshot]
  );

  // Recarrega o snapshot do projeto ativo quando o usuário troca de projeto.
  useEffect(() => {
    if (!editorRef.current || !activeProject) return;
    setSyncStatus('Carregando...');
    fetch(`/api/canvas?project=${encodeURIComponent(activeProject.slug)}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data && editorRef.current) {
          editorRef.current.loadSnapshot(json.data);
        }
        setSyncStatus('Sincronizado');
      })
      .catch(() => setSyncStatus('Erro ao carregar'));
  }, [activeProject]);

  return (
    <>
      <TopBar title="Moodboard & Canvas" />
      <div className="w-full h-full relative" style={{ zIndex: 0 }}>
        {!activeProject && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0e0e0e]/80">
            <span className="text-[#ffb4ab] font-mono text-sm">Selecione ou crie um projeto no topo da tela.</span>
          </div>
        )}
        <Tldraw persistenceKey={activeProject ? `docprepro-canvas-${activeProject.slug}` : undefined} onMount={handleMount} />

        <div className="absolute right-4 top-4 w-80 bg-[#1a1a1a] border border-[#262626] rounded-md shadow-2xl overflow-hidden z-50">
           <div className="p-3 border-b border-[#262626] bg-[#201f1f] flex justify-between items-center">
             <h3 className="text-sm font-semibold text-[#ffb000] font-mono">AI ASSISTANT</h3>
             <span className="text-xs text-[#00d0fe] font-mono">{syncStatus}</span>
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
