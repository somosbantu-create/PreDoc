import { readFile } from 'node:fs/promises';
import path from 'node:path';
import yaml from 'js-yaml';
import { GoogleGenerativeAI } from '@google/generative-ai';

type MotorBase = {
  local: boolean;
  modelo_texto?: string;
  modelo_embedding?: string;
  contexto?: number; // janela de contexto em tokens (Ollama usa 4096 se não for dito)
  max_resposta?: number; // limite de tokens gerados, evita respostas em laço
  tempo_limite_s?: number;
};
type MotorOllama = MotorBase & { tipo: 'ollama'; url: string };
type MotorGemini = MotorBase & { tipo: 'gemini'; chave_env: string };
type MotorOpenAI = MotorBase & { tipo: 'openai'; url: string; chave_env: string };
type Motor = MotorOllama | MotorGemini | MotorOpenAI;

export type Tarefa = 'embedding' | 'resposta_rag' | 'rascunho_tratamento' | 'pesquisador' | 'checador' | 'provocador';

type Config = { motores: Record<string, Motor>; tarefas: Record<string, string[]> };

const CONFIG_PATH = process.env.DOCPREPRO_MOTORES ?? path.join(process.cwd(), 'motores.yaml');

let cache: { config: Config; loadedAt: number } | null = null;

async function loadConfig(): Promise<Config> {
  // Relê o arquivo a cada 10 s, para trocar de modelo sem reiniciar o app.
  if (cache && Date.now() - cache.loadedAt < 10_000) return cache.config;
  const raw = await readFile(CONFIG_PATH, 'utf8');
  const config = yaml.load(raw) as Config;
  if (!config?.motores || !config?.tarefas) {
    throw new Error(`motores.yaml inválido em ${CONFIG_PATH}`);
  }
  cache = { config, loadedAt: Date.now() };
  return config;
}

async function motoresPara(tarefa: Tarefa, sensivel: boolean): Promise<[string, Motor][]> {
  const config = await loadConfig();
  const nomes = config.tarefas[tarefa] ?? [];
  const lista = nomes
    .map((nome) => [nome, config.motores[nome]] as [string, Motor])
    .filter(([nome, motor]) => {
      if (!motor) throw new Error(`motores.yaml: tarefa "${tarefa}" cita o motor "${nome}", que não existe`);
      return !sensivel || motor.local;
    });
  if (lista.length === 0) {
    throw new Error(
      sensivel
        ? `Nenhum motor local configurado para "${tarefa}": conteúdo sensível não pode sair da máquina.`
        : `Nenhum motor configurado para "${tarefa}" em motores.yaml.`
    );
  }
  return lista;
}

function chave(motor: { chave_env: string }): string {
  const valor = process.env[motor.chave_env];
  if (!valor) throw new Error(`${motor.chave_env} não está definida no .env`);
  return valor;
}

async function tentarEmOrdem<T>(
  tarefa: Tarefa,
  sensivel: boolean,
  executar: (motor: Motor) => Promise<T>
): Promise<{ resultado: T; motor: string }> {
  const erros: string[] = [];
  for (const [nome, motor] of await motoresPara(tarefa, sensivel)) {
    try {
      return { resultado: await executar(motor), motor: nome };
    } catch (erro) {
      const msg = erro instanceof Error ? erro.message : String(erro);
      console.warn(`[motores] ${tarefa} falhou em "${nome}": ${msg}`);
      erros.push(`${nome}: ${msg}`);
    }
  }
  throw new Error(`Todos os motores falharam para "${tarefa}" — ${erros.join(' | ')}`);
}

async function postJson(url: string, body: unknown, headers: Record<string, string> = {}, tempoLimiteS = 300) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(tempoLimiteS * 1000),
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

// ---------- Embeddings ----------

export type TipoEmbedding = 'documento' | 'consulta';

export async function gerarEmbedding(
  texto: string,
  tipo: TipoEmbedding = 'documento',
  opcoes: { sensivel?: boolean } = {}
): Promise<{ vetor: number[]; motor: string; modelo: string }> {
  const trecho = texto.slice(0, 8000);
  let modelo = '';
  const { resultado, motor } = await tentarEmOrdem('embedding', opcoes.sensivel ?? false, async (m) => {
    if (!m.modelo_embedding) throw new Error('motor sem modelo_embedding');
    modelo = m.modelo_embedding;
    if (m.tipo === 'ollama') {
      // Prefixos recomendados para o EmbeddingGemma; outros modelos aceitam sem problema.
      const entrada = tipo === 'consulta' ? `task: search result | query: ${trecho}` : `title: none | text: ${trecho}`;
      const data = await postJson(`${m.url}/api/embed`, { model: m.modelo_embedding, input: entrada });
      return data.embeddings[0] as number[];
    }
    if (m.tipo === 'openai') {
      const data = await postJson(
        `${m.url}/embeddings`,
        { model: m.modelo_embedding, input: trecho },
        { Authorization: `Bearer ${chave(m)}` }
      );
      return data.data[0].embedding as number[];
    }
    const genai = new GoogleGenerativeAI(chave(m)).getGenerativeModel({ model: m.modelo_embedding });
    const r = await genai.embedContent(trecho);
    return r.embedding.values;
  });
  return { vetor: resultado, motor, modelo };
}

// ---------- Texto ----------

export class SemMotor extends Error {}

export async function gerarTexto(
  tarefa: Tarefa,
  prompt: string,
  opcoes: { sensivel?: boolean } = {}
): Promise<{ texto: string; motor: string }> {
  const sensivel = opcoes.sensivel ?? false;
  const prontos = ((await loadConfig()).tarefas[tarefa] ?? [])
    .map((n) => cache!.config.motores[n])
    .filter((m) => m && (!sensivel || m.local) && (m.tipo === 'ollama' || Boolean(process.env[m.chave_env])));
  if (!prontos.length) {
    throw new SemMotor(
      'Nenhum motor de texto está ligado para esta tarefa. Peça pela conversa do Claude Code (por exemplo: "rode o Checador no projeto"), ou cole uma chave de API no .env.'
    );
  }
  const { resultado, motor } = await tentarEmOrdem(tarefa, opcoes.sensivel ?? false, async (m) => {
    if (!m.modelo_texto) throw new Error('motor sem modelo_texto');
    if (m.tipo === 'ollama') {
      const data = await postJson(
        `${m.url}/api/chat`,
        {
          model: m.modelo_texto,
          messages: [{ role: 'user', content: prompt }],
          stream: false,
          think: false,
          // Sem num_ctx o Ollama corta o começo de prompts longos, e as instruções se perdem.
          options: { num_ctx: m.contexto ?? 8192, num_predict: m.max_resposta ?? 1200 },
        },
        {},
        m.tempo_limite_s
      );
      return data.message.content as string;
    }
    if (m.tipo === 'openai') {
      const data = await postJson(
        `${m.url}/chat/completions`,
        { model: m.modelo_texto, messages: [{ role: 'user', content: prompt }], max_tokens: m.max_resposta ?? 1200 },
        { Authorization: `Bearer ${chave(m)}` },
        m.tempo_limite_s
      );
      return data.choices[0].message.content as string;
    }
    const genai = new GoogleGenerativeAI(chave(m)).getGenerativeModel({ model: m.modelo_texto });
    return (await genai.generateContent(prompt)).response.text();
  });
  return { texto: resultado, motor };
}

export type EstadoMotor = { nome: string; pronto: boolean; motivo: string | null; embedding: boolean };

// Diz quais motores estão de pé agora, para o painel avisar antes de a pessoa descobrir no meio do trabalho.
export async function estadoDosMotores(): Promise<{ motores: EstadoMotor[]; buscaPronta: boolean; textoPronto: boolean }> {
  const config = await loadConfig();
  const motores = await Promise.all(
    Object.entries(config.motores).map(async ([nome, m]): Promise<EstadoMotor> => {
      const embedding = Boolean(m.modelo_embedding);
      if (m.tipo === 'ollama') {
        try {
          const r = await fetch(`${m.url}/api/tags`, { signal: AbortSignal.timeout(1500) });
          if (!r.ok) throw new Error(String(r.status));
          const nomes = ((await r.json()).models ?? []).map((x: { name: string }) => x.name);
          const tem = (modelo?: string) => !modelo || nomes.some((n: string) => n === modelo || n.startsWith(`${modelo}:`));
          const falta = [m.modelo_texto, m.modelo_embedding].filter((x) => !tem(x));
          return { nome, embedding, pronto: !falta.length, motivo: falta.length ? `falta baixar: ${falta.join(', ')}` : null };
        } catch {
          return { nome, embedding, pronto: false, motivo: 'o Ollama não está aberto' };
        }
      }
      const temChave = Boolean(process.env[(m as { chave_env: string }).chave_env]);
      return { nome, embedding, pronto: temChave, motivo: temChave ? null : `sem chave (${(m as { chave_env: string }).chave_env}) no .env` };
    })
  );
  const pronto = (tarefa: Tarefa) => (config.tarefas[tarefa] ?? []).some((n) => motores.find((x) => x.nome === n)?.pronto);
  return { motores, buscaPronta: pronto('embedding'), textoPronto: pronto('checador') };
}

// Há algum motor configurado para a tarefa? (não testa se está de pé)
export async function temMotor(tarefa: Tarefa): Promise<boolean> {
  return ((await loadConfig()).tarefas[tarefa] ?? []).length > 0;
}
