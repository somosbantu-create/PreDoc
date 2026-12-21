// Fachada mantida para as rotas existentes. Quem decide o modelo é o motores.yaml.
import { gerarEmbedding, gerarTexto } from './motores';

export async function embedText(
  text: string,
  taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY' = 'RETRIEVAL_DOCUMENT',
  opcoes: { sensivel?: boolean } = {}
): Promise<number[]> {
  const { vetor } = await gerarEmbedding(text, taskType === 'RETRIEVAL_QUERY' ? 'consulta' : 'documento', opcoes);
  return vetor;
}

export async function generateAnswer(prompt: string, opcoes: { sensivel?: boolean } = {}): Promise<string> {
  const { texto } = await gerarTexto('resposta_rag', prompt, opcoes);
  return texto;
}
