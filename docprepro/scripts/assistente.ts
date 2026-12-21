// Ponte entre os assistentes do DocPrePro e uma conversa do Claude Code (ou uma tarefa agendada).
// O modelo da conversa faz o papel do assistente; o código daqui busca as fontes, confere as
// citações, grava o resultado e abre a tarefa de revisão, igual à interface.
//
// Na pasta docprepro:
//   npm run -s assistente -- projetos
//   npm run -s assistente -- preparar  --projeto DOC-004_NOME --tipo pesquisador|checador|provocador [--entrada "..."]
//   npm run -s assistente -- registrar --projeto DOC-004_NOME --pendente <id> --arquivo resposta.md [--motor "claude-code"]
//   npm run -s assistente -- pendentes [--projeto DOC-004_NOME]   (tarefas de assistente a fazer até hoje)
//   npm run -s assistente -- concluir  --projeto DOC-004_NOME --tarefa <id>
import fs from 'fs/promises';
import path from 'path';
import { ASSISTENTES, prepararAssistente, registrarResultado, type Preparo, type TipoAssistente } from '../src/lib/assistentes';
import { getProjectDir, gravarArquivo } from '../src/lib/data-dir';
import { listProjects } from '../src/lib/projects';
import { atualizarTarefa, listarTarefas } from '../src/lib/tarefas';

const [, , comando, ...resto] = process.argv;
function arg(nome: string): string | undefined {
  const i = resto.indexOf(`--${nome}`);
  return i >= 0 ? resto[i + 1] : undefined;
}
function obrigatorio(nome: string): string {
  const v = arg(nome);
  if (!v) throw new Error(`Falta --${nome}`);
  return v;
}
const pastaPendentes = (projeto: string) => path.join(getProjectDir(projeto), 'assistentes', '_pendentes');
const hoje = () => new Date().toISOString().slice(0, 10);

async function main() {
  if (comando === 'projetos') {
    for (const p of await listProjects()) console.log(`${p.slug}\t${p.title}`);
    return;
  }

  if (comando === 'preparar') {
    const projeto = obrigatorio('projeto');
    const tipo = obrigatorio('tipo') as TipoAssistente;
    if (!ASSISTENTES[tipo]) throw new Error('--tipo deve ser pesquisador, checador ou provocador');
    const preparo = await prepararAssistente(projeto, tipo, arg('entrada') ?? '');
    const id = `${new Date().toISOString().replace(/[:.]/g, '-')}--${tipo}`;
    await gravarArquivo(path.join(pastaPendentes(projeto), `${id}.json`), JSON.stringify(preparo, null, 2));
    console.log(`PENDENTE ${id}`);
    console.log(`Responda ao pedido abaixo como o ${ASSISTENTES[tipo].nome}, grave a resposta num arquivo .md e rode:`);
    console.log(`npm run -s assistente -- registrar --projeto ${projeto} --pendente ${id} --arquivo <resposta.md>`);
    console.log('===== PEDIDO =====');
    console.log(preparo.prompt);
    return;
  }

  if (comando === 'registrar') {
    const projeto = obrigatorio('projeto');
    const id = obrigatorio('pendente');
    if (!/^[\w-]+$/.test(id)) throw new Error('--pendente inválido');
    const arquivoPendente = path.join(pastaPendentes(projeto), `${id}.json`);
    const preparo = JSON.parse(await fs.readFile(arquivoPendente, 'utf-8')) as Preparo;
    const texto = await fs.readFile(obrigatorio('arquivo'), 'utf-8');
    const ex = await registrarResultado(projeto, preparo, texto, arg('motor') ?? 'claude-code');
    await fs.unlink(arquivoPendente).catch(() => null);
    console.log(`REGISTRADO ${ex.id}`);
    if (ex.veredito) console.log(`Veredito: ${ex.veredito}`);
    if (ex.verificacao) {
      const v = ex.verificacao;
      console.log(`Citações: ${v.citacoes.length}; com problema: ${v.problemas}; sem trecho: ${v.semTrecho}; ${v.confiavel ? 'conferidas' : 'REVISAR: há citação que não confere com a fonte'}`);
    }
    console.log(`Tarefa de revisão criada no quadro: ${ex.tarefaId}`);
    return;
  }

  if (comando === 'pendentes') {
    const projetos = arg('projeto') ? [arg('projeto')!] : (await listProjects()).map((p) => p.slug);
    for (const projeto of projetos) {
      for (const t of await listarTarefas(projeto)) {
        const doAssistente = t.responsavel?.tipo === 'assistente';
        const aberta = t.estado === 'a_fazer' || t.estado === 'fazendo';
        const vence = !t.inicio || t.inicio <= hoje();
        if (doAssistente && aberta && vence) console.log(`${projeto}\t${t.id}\t${t.responsavel?.nome}\t${t.prazo ?? ''}\t${t.titulo}`);
      }
    }
    return;
  }

  if (comando === 'concluir') {
    const projeto = obrigatorio('projeto');
    await atualizarTarefa(projeto, obrigatorio('tarefa'), { estado: 'revisao' });
    console.log('Tarefa passada para revisão.');
    return;
  }

  console.log('Comandos: projetos | preparar | registrar | pendentes | concluir (veja o começo de scripts/assistente.ts)');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
