import fs from 'fs/promises';
import path from 'path';
import matter from 'gray-matter';
import { getProjectDir, gravarArquivo } from './data-dir';
import { atualizarNotaNoCofre } from './cofre';
import { getProject } from './projects';

// A ficha do projeto (projeto.md): o ponto de partida da pré-produção.
// Todos os assistentes leem esta ficha antes de trabalhar.

export const MODOS_DOCUMENTAIS = [
  { id: 'expositivo', nome: 'Expositivo', dica: 'Argumenta sobre o mundo, em geral com narração.' },
  { id: 'observacional', nome: 'Observacional', dica: 'Acompanha a vida sem intervir.' },
  { id: 'participativo', nome: 'Participativo', dica: 'O encontro entre quem filma e quem é filmado aparece.' },
  { id: 'reflexivo', nome: 'Reflexivo', dica: 'O filme questiona a própria representação.' },
  { id: 'performatico', nome: 'Performático', dica: 'Parte da experiência e da subjetividade de quem faz.' },
  { id: 'poetico', nome: 'Poético', dica: 'Organiza imagens e sons por ritmo e associação.' },
] as const;

export type FichaProjeto = {
  tema: string;
  pergunta: string; // a pergunta que o filme persegue
  abordagem: string; // como o filme vai olhar
  modos: string[]; // modos documentais (Nichols), podem se combinar
  publico: string;
  formato: string; // curta, média, longa, série
  duracao: string;
  prazoEntrega: string | null;
  equipe: string;
  editais: string; // editais ou janelas de financiamento em vista
  notas: string;
  atualizadoEm: string | null;
};

const arquivo = (projeto: string) => path.join(getProjectDir(projeto), 'projeto.md');

export function fichaVazia(): FichaProjeto {
  return {
    tema: '',
    pergunta: '',
    abordagem: '',
    modos: [],
    publico: '',
    formato: '',
    duracao: '',
    prazoEntrega: null,
    equipe: '',
    editais: '',
    notas: '',
    atualizadoEm: null,
  };
}

export async function lerFichaProjeto(projeto: string): Promise<FichaProjeto> {
  try {
    const parsed = matter(await fs.readFile(arquivo(projeto), 'utf-8'));
    return { ...fichaVazia(), ...(parsed.data as Partial<FichaProjeto>), notas: parsed.content.trim() };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return fichaVazia();
    throw e;
  }
}

export async function salvarFichaProjeto(projeto: string, patch: Partial<FichaProjeto>): Promise<FichaProjeto> {
  const atual = await lerFichaProjeto(projeto);
  const nova: FichaProjeto = { ...atual, ...patch, atualizadoEm: new Date().toISOString() };
  const { notas, ...frontmatter } = nova;
  await fs.mkdir(path.dirname(arquivo(projeto)), { recursive: true });
  await gravarArquivo(arquivo(projeto), matter.stringify(notas || '', frontmatter));
  // A nota do segundo cérebro acompanha a ficha; uma falha ali não impede salvar.
  const info = await getProject(projeto);
  await atualizarNotaNoCofre(projeto, info?.title ?? projeto, nova).catch((e) => console.error('Cofre:', e));
  return nova;
}

export function fichaComoTexto(f: FichaProjeto): string {
  const modos = f.modos
    .map((m) => MODOS_DOCUMENTAIS.find((x) => x.id === m)?.nome ?? m)
    .join(', ');
  return [
    `Tema: ${f.tema || '(a definir)'}`,
    `Pergunta do filme: ${f.pergunta || '(a definir)'}`,
    `Abordagem: ${f.abordagem || '(a definir)'}`,
    `Modos documentais: ${modos || '(a definir)'}`,
    `Público: ${f.publico || '(a definir)'}`,
    `Formato: ${[f.formato, f.duracao].filter(Boolean).join(', ') || '(a definir)'}`,
  ].join('\n');
}
