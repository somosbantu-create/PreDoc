'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Project = {
  id: string;
  title: string;
  slug: string;
  createdAt: string;
};

type ProjectContextValue = {
  projects: Project[];
  activeProject: Project | null;
  setActiveProjectSlug: (slug: string) => void;
  createProject: (title: string) => Promise<Project>;
  loading: boolean;
  refresh: () => Promise<void>;
};

const ProjectContext = createContext<ProjectContextValue | null>(null);
const STORAGE_KEY = 'docprepro_active_project';

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const res = await fetch('/api/projects');
    const data = await res.json();
    if (data.success) setProjects(data.projects as Project[]);
  }, []);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (stored) setActiveSlug(stored);
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  useEffect(() => {
    // Também cai no primeiro projeto quando o guardado não existe mais (ex.: a pasta de dados mudou).
    if (projects.length > 0 && (!activeSlug || !projects.some((p) => p.slug === activeSlug))) {
      setActiveSlug(projects[0].slug);
    }
  }, [activeSlug, projects]);

  const setActiveProjectSlug = useCallback((slug: string) => {
    setActiveSlug(slug);
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, slug);
  }, []);

  const createProject = useCallback(
    async (title: string) => {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to create project');

      const project = data.project as Project;
      setProjects((prev) => [...prev, project].sort((a, b) => a.title.localeCompare(b.title)));
      setActiveProjectSlug(project.slug);
      return project;
    },
    [setActiveProjectSlug]
  );

  const activeProject = projects.find((p) => p.slug === activeSlug) ?? null;

  return (
    <ProjectContext.Provider value={{ projects, activeProject, setActiveProjectSlug, createProject, loading, refresh }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useActiveProject(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useActiveProject must be used within a ProjectProvider');
  return ctx;
}
