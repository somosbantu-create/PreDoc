import { createReadStream } from 'fs';
import fs from 'fs/promises';
import { Readable } from 'stream';
import path from 'path';
import { createHash } from 'crypto';
import { getProjectDir, gravarArquivo } from '@/lib/data-dir';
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
    // Miniatura para o grafo: imagem pequena, guardada para não refazer a cada abertura.
    if (sp.get('mini') && mime.startsWith('image/')) {
      const { mtimeMs } = await fs.stat(caminho);
      const chave = createHash('sha1').update(`${nome}:${size}:${mtimeMs}`).digest('hex');
      const guardada = path.join(getProjectDir(projeto), 'indices', 'miniaturas', `${chave}.webp`);
      let dados: Buffer | null = await fs.readFile(guardada).catch(() => null);
      if (!dados) {
        const sharp = (await import('sharp')).default;
        dados = await sharp(caminho).rotate().resize(192, 192, { fit: 'cover' }).webp({ quality: 70 }).toBuffer();
        await gravarArquivo(guardada, dados as Buffer).catch(() => null);
      }
      return new Response(new Uint8Array(dados as Buffer), {
        headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=86400' },
      });
    }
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
