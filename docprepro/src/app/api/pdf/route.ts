import { promises as fs } from 'fs';
import path from 'path';
import { extractText, getDocumentProxy } from 'unpdf';
import { erro, ok } from '@/lib/api';
import { caminhoMidia, pastaDestino } from '@/lib/acervo';
import { createDocument, listDocuments } from '@/lib/documents';
import { embedText } from '@/lib/embeddings';
import { autoLinkDocument } from '@/lib/autolink';
import { indexarPendentes } from '@/lib/trechos';

// Lê um PDF como fonte: o arquivo fica na pasta do projeto e o texto vira ficha pesquisável.
// POST multipart (project, arquivo, sensivel?) -> envia e lê
// POST JSON { project, nome, sensivel? }       -> lê um PDF que já está na pasta do projeto
export async function POST(req: Request) {
  try {
    let projeto = '';
    let nome = '';
    let sensivel = false;
    if ((req.headers.get('content-type') ?? '').includes('multipart/form-data')) {
      const form = await req.formData();
      projeto = String(form.get('project') ?? '');
      sensivel = form.get('sensivel') === 'true';
      const a = form.get('arquivo');
      if (!projeto || !(a instanceof File)) return erro('project e arquivo são obrigatórios', 400);
      const arquivo = path.basename(a.name).replace(/[<>:"|?*]/g, '_');
      if (!/\.pdf$/i.test(arquivo)) return erro('O arquivo precisa ser um PDF.', 400);
      nome = `${pastaDestino(arquivo)}/${arquivo}`;
      const destino = caminhoMidia(projeto, nome);
      await fs.mkdir(path.dirname(destino), { recursive: true });
      await fs.writeFile(destino, Buffer.from(await a.arrayBuffer()));
    } else {
      const corpo = await req.json();
      projeto = corpo.project ?? '';
      nome = corpo.nome ?? '';
      sensivel = Boolean(corpo.sensivel);
      if (!projeto || !/\.pdf$/i.test(nome)) return erro('project e nome de um PDF são obrigatórios', 400);
    }

    const ja = (await listDocuments(projeto)).find((d) => d.metadata?.arquivo === nome);
    if (ja) return ok({ document: ja, jaExistia: true });

    const dados = new Uint8Array(await fs.readFile(caminhoMidia(projeto, nome)));
    const pdf = await getDocumentProxy(dados);
    const { totalPages, text } = await extractText(pdf, { mergePages: false });
    const texto = text
      .map((t, i) => (t.trim() ? `[p. ${i + 1}]\n${t.trim()}` : ''))
      .filter(Boolean)
      .join('\n\n');
    if (texto.replace(/\[p\. \d+\]/g, '').trim().length < 200) {
      return erro('Este PDF não tem texto para ler (parece digitalizado como imagem). Ele precisa passar por OCR antes.', 422);
    }

    const titulo = path.basename(nome).replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
    const document = await createDocument(projeto, {
      title: titulo,
      content: texto,
      type: 'pdf',
      source_url: null,
      metadata: { arquivo: nome, paginas: totalPages, sensivel, adicionado_em: new Date().toISOString() },
    });
    let relacoesSugeridas = 0;
    let indexada = true;
    try {
      const embedding = await embedText(texto, 'RETRIEVAL_DOCUMENT', { sensivel });
      const r = await autoLinkDocument({
        projectSlug: projeto,
        documentId: document.id,
        nodeType: 'SOURCE',
        nodeContent: `PDF: ${titulo.slice(0, 50)}`,
        embedding,
      });
      relacoesSugeridas = r.suggestedEdges;
    } catch (e) {
      indexada = false;
      console.error('AutoLink falhou (o PDF foi salvo):', e);
    }
    // Um livro leva alguns minutos para indexar por trechos: segue em segundo plano.
    void indexarPendentes(projeto).catch((e) => console.error('Trechos:', e));
    return ok({ document: { ...document, content: undefined }, paginas: totalPages, caracteres: texto.length, relacoesSugeridas, indexada });
  } catch (e) {
    return erro(e);
  }
}
