import fs from 'fs/promises';
import path from 'path';
import { erro, ok } from '@/lib/api';
import { caminhoMidia, desligar, detalharItem, ligar, montarAcervo, pastaDestino, pastaMidia, removerFonte, TIPOS_RELACAO } from '@/lib/acervo';
import { createNode } from '@/lib/graph';

// GET ?project=x        -> itens e relações (o grafo)
// GET ?project=x&id=y   -> detalhe de um item, para o visualizador
export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const projeto = sp.get('project');
    if (!projeto) return erro('project é obrigatório', 400);
    const id = sp.get('id');
    if (id) {
      const item = await detalharItem(projeto, id);
      return item ? ok({ item }) : erro('Item não encontrado', 404);
    }
    return ok({ ...(await montarAcervo(projeto)), tiposRelacao: TIPOS_RELACAO, pastaMidia: pastaMidia(projeto) });
  } catch (e) {
    return erro(e);
  }
}

// POST JSON { project, acao: 'ligar', origem, destino, tipo } | { acao: 'conceito', titulo }
// POST multipart (project, arquivo) -> envia mídia para a pasta midia/
export async function POST(req: Request) {
  try {
    if ((req.headers.get('content-type') ?? '').includes('multipart/form-data')) {
      const form = await req.formData();
      const projeto = String(form.get('project') ?? '');
      const arquivos = form.getAll('arquivo').filter((a): a is File => a instanceof File);
      if (!projeto || !arquivos.length) return erro('project e arquivo são obrigatórios', 400);
      const nomes: string[] = [];
      for (const a of arquivos) {
        const arquivo = path.basename(a.name).replace(/[<>:"|?*]/g, '_');
        const nome = `${pastaDestino(arquivo)}/${arquivo}`;
        const destino = caminhoMidia(projeto, nome);
        await fs.mkdir(path.dirname(destino), { recursive: true });
        await fs.writeFile(destino, Buffer.from(await a.arrayBuffer()));
        nomes.push(nome);
      }
      return ok({ enviados: nomes });
    }
    const { project, acao, origem, destino, tipo, titulo } = await req.json();
    if (!project) return erro('project é obrigatório', 400);
    if (acao === 'ligar') {
      if (!origem || !destino || origem === destino) return erro('origem e destino diferentes são obrigatórios', 400);
      return ok({ relacao: await ligar(project, origem, destino, tipo || 'relacionado') });
    }
    if (acao === 'conceito') {
      if (!titulo?.trim()) return erro('titulo é obrigatório', 400);
      return ok({ no: await createNode(project, { type: 'CONCEPT', content: titulo.trim() }) });
    }
    return erro('acao desconhecida', 400);
  } catch (e) {
    return erro(e);
  }
}

export async function DELETE(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const projeto = sp.get('project');
    const fonte = sp.get('fonte');
    if (projeto && fonte) {
      return (await removerFonte(projeto, fonte)) ? ok({}) : erro('Fonte não encontrada', 404);
    }
    const id = sp.get('relacao');
    if (!projeto || !id) return erro('project e relacao ou fonte são obrigatórios', 400);
    await desligar(projeto, id);
    return ok({});
  } catch (e) {
    return erro(e);
  }
}
