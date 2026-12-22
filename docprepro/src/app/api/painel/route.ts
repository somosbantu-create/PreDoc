import fs from 'fs/promises';
import path from 'path';
import { erro, ok } from '@/lib/api';
import { getProjectDir, getProjectRoot } from '@/lib/data-dir';

// O Drive cria cópias como "tarefas (1).json" quando dois lados editam ao mesmo tempo.
async function procurarConflitos(dir: string, base = dir): Promise<string[]> {
  const achados: string[] = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) achados.push(...(await procurarConflitos(p, base)));
    else if (/ \(\d+\)\.[^.]+$|conflict/i.test(e.name)) achados.push(path.relative(base, p));
  }
  return achados;
}
import { listDocuments } from '@/lib/documents';
import { listarFichas } from '@/lib/fichas';
import { listarTarefas } from '@/lib/tarefas';
import { lerSecoes, SECOES_ESCRITAS } from '@/lib/tratamento';
import { lerFichaProjeto } from '@/lib/projeto-ficha';
import { listarExecucoes } from '@/lib/assistentes';
import { listEdges } from '@/lib/graph';
import { estadoDosMotores } from '@/lib/motores';
import { bloqueioDeFilmagem, type Pessoa } from '@/lib/modelo';

export async function GET(req: Request) {
  try {
    const projeto = new URL(req.url).searchParams.get('project');
    if (!projeto) return erro('project é obrigatório', 400);
    const [fontes, pessoas, locacoes, tarefas, { secoes }, ficha, execs, arestas] = await Promise.all([
      listDocuments(projeto),
      listarFichas(projeto, 'pessoa') as Promise<Pessoa[]>,
      listarFichas(projeto, 'locacao'),
      listarTarefas(projeto),
      lerSecoes(projeto),
      lerFichaProjeto(projeto),
      listarExecucoes(projeto),
      listEdges(projeto),
    ]);
    const hoje = new Date().toISOString().slice(0, 10);
    const abertas = tarefas.filter((t) => t.estado !== 'feito');
    const camposFicha = [ficha.tema, ficha.pergunta, ficha.abordagem, ficha.publico, ficha.formato];
    const [conflitos, motores] = await Promise.all([procurarConflitos(getProjectDir(projeto)), estadoDosMotores()]);
    return ok({
      pasta: getProjectRoot(projeto),
      pastaDados: getProjectDir(projeto),
      conflitos,
      motores,
      ficha: { tema: ficha.tema, pergunta: ficha.pergunta, preenchida: camposFicha.filter(Boolean).length, total: camposFicha.length, prazoEntrega: ficha.prazoEntrega },
      fontes: fontes.length,
      pessoas: {
        total: pessoas.length,
        autorizadas: pessoas.filter((p) => p.estadoAcesso === 'autorizado').length,
        prontasParaFilmar: pessoas.filter((p) => !bloqueioDeFilmagem(p)).length,
      },
      locacoes: { total: locacoes.length, autorizadas: locacoes.filter((l) => l.estadoAcesso === 'autorizado').length },
      tratamento: { escritas: SECOES_ESCRITAS.filter((s) => secoes[s.id]?.trim()).length, total: SECOES_ESCRITAS.length },
      tarefas: {
        abertas: abertas.length,
        atrasadas: abertas.filter((t) => t.prazo && t.prazo < hoje).length,
        emRevisao: tarefas.filter((t) => t.estado === 'revisao').length,
        proximas: abertas
          .filter((t) => t.prazo)
          .sort((a, b) => (a.prazo! < b.prazo! ? -1 : 1))
          .slice(0, 6),
      },
      assistentes: execs.length,
      relacoesSugeridas: arestas.filter((e) => e.estado === 'sugerida' || (!e.estado && (e.notes ?? '').includes('AutoLink'))).length,
    });
  } catch (e) {
    return erro(e);
  }
}
