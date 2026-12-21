import fs from 'fs/promises';
import path from 'path';
import { adotarProjeto, createProject } from './projects';
import { getCofreDir, registrarNoEstudio, sincronizarEstudio } from './cofre';
import { getProjectRoot } from './data-dir';

// Fila de pedidos de documentário deixados por agentes que não rodam nada no Windows.
// Um pedido é um .json em AREAS/documentarios/_pedidos/ do cofre:
//   { "titulo": "Memória viva", "cliente": "Instituto X", "nome": "Memoria viva", "prazo": "2027-03-10",
//     "tema": "...", "pergunta": "...", "briefing": "...", "pedido_por": "Claude", "pedido_em": "2026-12-21" }
// Só "titulo" é obrigatório. Para ligar a ferramenta a um DOC que já existe: { "adotar": "DOC-003_ABOLICIONISTAS" }. Feito, o arquivo vai para _pedidos/feitos/ com o código criado; com erro, para _pedidos/erros/.

type Pedido = {
  titulo?: string;
  cliente?: string;
  nome?: string;
  prazo?: string;
  tema?: string;
  pergunta?: string;
  briefing?: string;
  adotar?: string; // pasta de um DOC que já existe, ex.: "DOC-003_ABOLICIONISTAS"
  [k: string]: unknown;
};

let rodando = false;

function pastaPedidos(): string | null {
  const cofre = getCofreDir();
  return cofre ? path.join(cofre, 'AREAS', 'documentarios', '_pedidos') : null;
}

export async function processarPedidos(): Promise<string[]> {
  const pasta = pastaPedidos();
  if (!pasta || rodando) return [];
  rodando = true;
  const criados: string[] = [];
  try {
    const arquivos = (await fs.readdir(pasta).catch(() => [] as string[])).filter((n) => n.endsWith('.json')).sort();
    for (const nome of arquivos) {
      // Reserva o pedido renomeando o arquivo: se o servidor e o "npm run pedidos" rodarem juntos,
      // só um dos dois consegue, e o projeto não nasce duas vezes.
      const origem = path.join(pasta, `${nome}.processando`);
      if (!(await fs.rename(path.join(pasta, nome), origem).then(() => true, () => false))) continue;
      let pedido: Pedido = {};
      try {
        pedido = JSON.parse((await fs.readFile(origem, 'utf-8')).replace(/^\uFEFF/, ''));
        const opcoes = { cliente: pedido.cliente, nome: pedido.nome, prazo: pedido.prazo, tema: pedido.tema, pergunta: pedido.pergunta, briefing: pedido.briefing };
        let projeto;
        if (pedido.adotar) {
          // A pasta pode ainda não existir (reorganização do estúdio por rodar): o pedido espera na fila.
          const existe = await fs.stat(getProjectRoot(String(pedido.adotar))).then((x) => x.isDirectory(), () => false);
          if (!existe) {
            await fs.rename(origem, path.join(pasta, nome)).catch(() => null);
            continue;
          }
          projeto = await adotarProjeto(String(pedido.adotar), pedido.titulo, opcoes);
        } else {
          if (!pedido.titulo || typeof pedido.titulo !== 'string') throw new Error('pedido sem "titulo"');
          projeto = await createProject(pedido.titulo, opcoes);
        }
        await sincronizarEstudio(projeto.slug).catch((e) => console.error('Estúdio:', e));
        await registrarNoEstudio(projeto.slug, projeto.title, pedido.cliente ?? '').catch((e) => console.error('Registro:', e));
        await fs.mkdir(path.join(pasta, 'feitos'), { recursive: true });
        const feito = { ...pedido, criado: projeto.slug, criado_em: new Date().toISOString() };
        await fs.writeFile(path.join(pasta, 'feitos', nome), JSON.stringify(feito, null, 2), 'utf-8');
        await fs.unlink(origem);
        criados.push(projeto.slug);
        console.log(`Pedido ${nome}: criado ${projeto.slug}`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error(`Pedido ${nome}:`, msg);
        await fs.mkdir(path.join(pasta, 'erros'), { recursive: true });
        await fs.rename(origem, path.join(pasta, 'erros', nome)).catch(() => null);
        await fs.writeFile(path.join(pasta, 'erros', `${nome}.erro.txt`), msg, 'utf-8').catch(() => null);
      }
    }
  } finally {
    rodando = false;
  }
  return criados;
}

// Chamado quando o servidor sobe: processa a fila na hora e depois a cada minuto.
export function iniciarFilaDePedidos() {
  processarPedidos().catch((e) => console.error('Pedidos:', e));
  setInterval(() => processarPedidos().catch((e) => console.error('Pedidos:', e)), 60_000).unref?.();
}
