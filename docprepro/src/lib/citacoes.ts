// Verificação de citações feita por código, não pelo modelo (ajuste de 21/12).
// Modelos pequenos inventam referências; aqui só vale o que existe nas fichas.

export type FonteCitavel = { titulo: string; texto: string };

export type ResultadoCitacao = {
  numero: number;
  existe: boolean;
  trecho: string | null;
  trechoConfere: boolean | null; // null quando a citação não trouxe trecho entre aspas
};

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export function verificarCitacoes(resposta: string, fontes: FonteCitavel[]) {
  // Formatos aceitos: [Fonte 2] ou [Fonte 2: "trecho literal"]
  const padrao = /\[Fonte\s+(\d+)(?:\s*:\s*["“]([^"”]+)["”])?\]/g;
  const resultados: ResultadoCitacao[] = [];
  for (const m of resposta.matchAll(padrao)) {
    const numero = Number(m[1]);
    const fonte = fontes[numero - 1];
    const trecho = m[2]?.trim() ?? null;
    resultados.push({
      numero,
      existe: Boolean(fonte),
      trecho,
      trechoConfere: trecho && fonte ? normalizar(fonte.texto).includes(normalizar(trecho)) : trecho ? false : null,
    });
  }
  const problemas = resultados.filter((r) => !r.existe || r.trechoConfere === false);
  const semTrecho = resultados.filter((r) => r.existe && r.trecho === null);
  return {
    citacoes: resultados,
    semCitacao: resultados.length === 0,
    problemas: problemas.length,
    semTrecho: semTrecho.length, // a fonte existe, mas não dá para conferir o que foi afirmado
    confiavel: resultados.length > 0 && problemas.length === 0 && semTrecho.length === 0,
  };
}
