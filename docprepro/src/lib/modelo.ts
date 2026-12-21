// Modelo de dados único do DocPrePro (plano, ajustes de 21/12).
// Todas as telas e assistentes leem e escrevem estes três formatos:
//   Ficha    = um registro em Markdown com frontmatter (fonte, pessoa, locação...)
//   Relação  = uma ligação tipada entre duas fichas (graph/edges.json)
//   Tarefa   = um item do quadro, de pessoa ou de assistente (tarefas.json)
// As fontes coletadas (documents/) já são fichas do tipo "fonte".

export type TipoFicha = 'fonte' | 'pessoa' | 'locacao';

export type FichaBase = {
  id: string;
  tipo: TipoFicha;
  titulo: string;
  notas: string; // corpo em Markdown
  sensivel: boolean; // sensível só passa por motores locais
  criadoEm: string;
  atualizadoEm: string;
};

export const ESTADOS_ACESSO_PESSOA = [
  'a_contatar',
  'contatado',
  'pre_entrevista',
  'autorizado',
  'recusou',
] as const;
export type EstadoAcessoPessoa = (typeof ESTADOS_ACESSO_PESSOA)[number];

export const ESTADOS_ACESSO_LOCACAO = ['a_verificar', 'contatado', 'visitado', 'autorizado', 'recusou'] as const;
export type EstadoAcessoLocacao = (typeof ESTADOS_ACESSO_LOCACAO)[number];

export const ROTULO_ESTADO: Record<string, string> = {
  a_contatar: 'A contatar',
  a_verificar: 'A verificar',
  contatado: 'Contatado',
  pre_entrevista: 'Pré-entrevista feita',
  visitado: 'Visitado',
  autorizado: 'Autorizado',
  recusou: 'Recusou',
};

export type Pessoa = FichaBase & {
  tipo: 'pessoa';
  papel: string; // personagem, especialista, fonte de bastidor...
  contato: string;
  estadoAcesso: EstadoAcessoPessoa;
  termoImagemVoz: { assinado: boolean; data: string | null };
};

export type Locacao = FichaBase & {
  tipo: 'locacao';
  endereco: string;
  responsavel: string;
  estadoAcesso: EstadoAcessoLocacao;
};

export type FichaEditavel = Pessoa | Locacao;

export type EstadoRelacao = 'sugerida' | 'aprovada';

export type QuemFaz = { tipo: 'pessoa'; nome: string } | { tipo: 'assistente'; nome: string };

export type TarefaProjeto = {
  id: string;
  titulo: string;
  etapa: 'pre' | 'producao' | 'pos';
  responsavel: QuemFaz | null;
  estado: 'a_fazer' | 'fazendo' | 'revisao' | 'feito' | 'bloqueada';
  inicio: string | null;
  prazo: string | null;
  fichas: string[]; // ids das fichas ligadas
  bloqueio: string | null;
  criadoEm: string;
};

// Regra da fase 2, já valendo: só se filma quem assinou o termo de imagem e voz.
export function bloqueioDeFilmagem(p: Pessoa): string | null {
  if (p.estadoAcesso === 'recusou') return `${p.titulo} recusou participar.`;
  if (!p.termoImagemVoz.assinado) return `Falta o termo de imagem e voz de ${p.titulo}.`;
  return null;
}
