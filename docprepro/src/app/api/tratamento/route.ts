import { NextResponse } from 'next/server';
import {
  SECOES_ESCRITAS,
  contextoParaRascunho,
  lerSecoes,
  montarTratamento,
  salvarSecoes,
  type IdSecao,
} from '@/lib/tratamento';
import { gerarTexto } from '@/lib/motores';
import { verificarCitacoes } from '@/lib/citacoes';
import { ROTULO_ESTADO } from '@/lib/modelo';

function erro(e: unknown, status = 500) {
  return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status });
}

// GET ?project=x            -> seções escritas + documento montado
// GET ?project=x&formato=md -> só o Markdown, para baixar
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const projeto = searchParams.get('project');
    if (!projeto) return erro('project é obrigatório', 400);
    const montado = await montarTratamento(projeto);
    if (searchParams.get('formato') === 'md') {
      return new NextResponse(montado, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="tratamento-${projeto}.md"`,
        },
      });
    }
    const { secoes, atualizadoEm } = await lerSecoes(projeto);
    return NextResponse.json({ success: true, definicoes: SECOES_ESCRITAS, secoes, atualizadoEm, montado });
  } catch (e) {
    return erro(e);
  }
}

export async function PUT(req: Request) {
  try {
    const { project, secoes } = await req.json();
    if (!project || typeof secoes !== 'object') return erro('project e secoes são obrigatórios', 400);
    const salvo = await salvarSecoes(project, secoes);
    return NextResponse.json({ success: true, ...salvo });
  } catch (e) {
    return erro(e);
  }
}

// POST { project, secao } -> rascunho da seção feito pelo modelo local, com citações conferidas.
// O rascunho não é gravado: a pessoa revisa e decide.
export async function POST(req: Request) {
  try {
    const { project, secao } = await req.json();
    const def = SECOES_ESCRITAS.find((s) => s.id === secao);
    if (!project || !def) return erro('project e secao válida são obrigatórios', 400);

    const { pessoas, locacoes, fontesCitaveis, secoes, projetoTxt } = await contextoParaRascunho(project, `${def.titulo}: ${def.dica}`);
    const pessoasTxt = pessoas
      .map((p) => `- ${p.titulo} (${p.papel || 'papel a definir'}; acesso: ${ROTULO_ESTADO[p.estadoAcesso]}): ${p.notas.slice(0, 400)}`)
      .join('\n');
    const locTxt = locacoes.map((l) => `- ${l.titulo}: ${l.notas.slice(0, 300)}`).join('\n');
    const fontesTxt = fontesCitaveis.map((f, i) => `[Fonte ${i + 1}] ${f.titulo}\n${f.texto}`).join('\n\n');
    const jaEscrito = SECOES_ESCRITAS.filter((s) => s.id !== secao && secoes[s.id as IdSecao])
      .map((s) => `${s.titulo}: ${secoes[s.id as IdSecao].slice(0, 600)}`)
      .join('\n');

    const prompt = `Você ajuda a escrever o tratamento de um documentário brasileiro. Escreva um RASCUNHO da seção "${def.titulo}" (${def.dica}).
Use só o que está abaixo. Não invente fatos, nomes, datas ou números. Onde faltar informação, escreva [A APURAR: o que falta].
Quando usar uma fonte, cite assim: [Fonte N: "trecho copiado literalmente da fonte"].
Escreva em português do Brasil, sem títulos, em no máximo 250 palavras.

PROJETO:
${projetoTxt || '(ficha do projeto ainda vazia)'}

PESSOAS:
${pessoasTxt || '(nenhuma)'}

LOCAÇÕES:
${locTxt || '(nenhuma)'}

JÁ ESCRITO NO TRATAMENTO:
${jaEscrito || '(nada)'}

FONTES:
${fontesTxt || '(nenhuma)'}

RASCUNHO:`;

    // Dados de pessoas: só motor local.
    const { texto, motor } = await gerarTexto('rascunho_tratamento', prompt, { sensivel: true });
    const verificacao = verificarCitacoes(texto, fontesCitaveis);
    return NextResponse.json({ success: true, rascunho: texto.trim(), motor, verificacao });
  } catch (e) {
    return erro(e);
  }
}
