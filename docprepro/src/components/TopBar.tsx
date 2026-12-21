'use client'

import { useState } from 'react';
import { useActiveProject } from '@/hooks/useActiveProject';

export default function TopBar({ title }: { title: string }) {
  const { projects, activeProject, setActiveProjectSlug, createProject, loading } = useActiveProject();
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [error, setError] = useState('');

  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value === '__new__') {
      setCreating(true);
      return;
    }
    setActiveProjectSlug(e.target.value);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      setError('');
      await createProject(newTitle.trim());
      setNewTitle('');
      setCreating(false);
    } catch (err: any) {
      setError(err.message || 'Erro ao criar projeto');
    }
  };

  return (
    <div className="h-16 bg-[#131313] border-b border-[#262626] flex items-center justify-between px-6 ml-64 fixed top-0 right-0 left-0 z-10">
      <div className="flex items-center space-x-4">
        <h2 className="text-lg font-medium text-[#e5e2e1] font-geist">{title}</h2>
      </div>
      <div className="flex items-center space-x-4">
        {creating ? (
          <form onSubmit={handleCreate} className="flex items-center space-x-2">
            <input
              autoFocus
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Nome do projeto"
              className="bg-[#1a1a1a] border border-[#262626] rounded text-sm px-2 py-1.5 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none"
            />
            <button type="submit" className="bg-[#ffb000] text-[#0d0d0d] px-3 py-1.5 rounded text-sm font-semibold hover:bg-[#ffba43] transition-colors">
              Criar
            </button>
            <button type="button" onClick={() => setCreating(false)} className="text-xs text-[#b4b5b5] hover:text-[#e5e2e1]">
              Cancelar
            </button>
          </form>
        ) : (
          <select
            value={activeProject?.slug ?? ''}
            onChange={handleSelect}
            disabled={loading}
            className="bg-[#1a1a1a] border border-[#262626] rounded text-sm px-2 py-1.5 text-[#e5e2e1] focus:border-[#ffb000] focus:outline-none min-w-[10rem]"
          >
            {projects.length === 0 && <option value="">Nenhum projeto</option>}
            {projects.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
            <option value="__new__">+ Novo projeto...</option>
          </select>
        )}
        {error && <span className="text-xs text-[#ffb4ab] font-mono">{error}</span>}
        <button className="bg-[#ffb000] text-[#0d0d0d] px-4 py-1.5 rounded text-sm font-semibold hover:bg-[#ffba43] transition-colors">
          Export
        </button>
      </div>
    </div>
  );
}
