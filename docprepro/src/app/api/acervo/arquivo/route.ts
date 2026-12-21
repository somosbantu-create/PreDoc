import { createReadStream } from 'fs';
import fs from 'fs/promises';
import { Readable } from 'stream';
import { erro } from '@/lib/api';
import { caminhoMidia, infoArquivo } from '@/lib/acervo';

// Serve uma mídia da pasta do projeto, com suporte a Range para avançar em vídeo e áudio.
export async function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const projeto = sp.get('project');
    const nome = sp.get('nome');
    if (!projeto || !nome) return erro('project e nome são obrigatórios', 400);
    const caminho = caminhoMidia(projeto, nome);
    const { size } = await fs.stat(caminho);
    const { mime } = infoArquivo(nome);
    const range = req.headers.get('range');
    const base = { 'Content-Type': mime, 'Accept-Ranges': 'bytes' };

    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      const inicio = m?.[1] ? Number(m[1]) : 0;
      const fim = m?.[2] ? Math.min(Number(m[2]), size - 1) : Math.min(inicio + 8 * 1_048_576, size - 1);
      if (inicio >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      const corpo = Readable.toWeb(createReadStream(caminho, { start: inicio, end: fim })) as ReadableStream;
      return new Response(corpo, {
        status: 206,
        headers: { ...base, 'Content-Range': `bytes ${inicio}-${fim}/${size}`, 'Content-Length': String(fim - inicio + 1) },
      });
    }
    const corpo = Readable.toWeb(createReadStream(caminho)) as ReadableStream;
    return new Response(corpo, { headers: { ...base, 'Content-Length': String(size) } });
  } catch (e) {
    return erro(e, 404);
  }
}
