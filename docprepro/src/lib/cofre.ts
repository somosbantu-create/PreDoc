import fs from 'fs/promises';
import path from 'path';
import matter from 'gray-matter';
import { getProjectRoot, gravarArquivo } from './data-dir';
import type { FichaProjeto } from './projeto-ficha';

// Nota de índice no segundo cérebro (Obsidian), em 1_Projects/. Segue o esquema de
// frontmatter do cofre (data, fonte, tipo, status, tags). A ferramenta só reescreve
// notas que ela mesma criou (gerado_por: docprepro).

export function getCofreDir(): string | null {
  return process.env.DOCPREPRO_VAULT_DIR || null;
}

export async function atualizarNotaNoCofre(slug: string, titulo: string, ficha: FichaProjeto) {
  const cofre = getCofreDir();
  if (!cofre) return { escrita: false, motivo: 'DOCPREPRO_VAULT_DIR não definido' };
  const nome = `Documentário - ${titulo.replace(/[\\/:*?"<>|]/g, '-')}.md`;
  const arquivo = path.join(cofre, '1_Projects', nome);

  try {
    const atual = matter(await fs.readFile(arquivo, 'utf-8'));
    if (atual.data.gerado_por !== 'docprepro') return { escrita: false, motivo: 'nota existente não foi criada pela ferramenta' };
  } catch {
    // ainda não existe
  }

  const pasta = getProjectRoot(slug);
  const frontmatter = {
    data: new Date().toISOString().slice(0, 10),
    fonte: pasta,
    tipo: 'Project',
    status: 'Rascunho',
    tags: ['documentario', 'docprepro'],
    gerado_por: 'docprepro',
  };
  const corpo = `# ${titulo}

> Nota mantida pelo DocPrePro. Escreva suas reflexões em outras notas e ligue-as aqui com [[links]].

- **Tema:** ${ficha.tema || '(a definir)'}
- **Pergunta do filme:** ${ficha.pergunta || '(a definir)'}
- **Abordagem:** ${ficha.abordagem || '(a definir)'}
- **Público:** ${ficha.publico || '(a definir)'}
- **Formato:** ${[ficha.formato, ficha.duracao].filter(Boolean).join(', ') || '(a definir)'}
- **Entrega:** ${ficha.prazoEntrega || '(a definir)'}

## Onde estão os arquivos

- Pasta no Drive: \`${pasta}\`
- Na ferramenta: http://localhost:3000/dashboard
`;
  await gravarArquivo(arquivo, matter.stringify(corpo, frontmatter));
  return { escrita: true, arquivo };
}
