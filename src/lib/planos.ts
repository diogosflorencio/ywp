export type Subtarefa = { texto: string; feito: boolean };
export type Coluna = { id: number; nome: string; ordem: number };
export type Cartao = { id: number; coluna_id: number; titulo: string; detalhes: string | null; prazo: string | null; subtarefas: Subtarefa[]; ordem: number };
export type Quadro = { colunas: Coluna[]; cartoes: Cartao[] };

/** Percentual das subtarefas feitas, ou null quando o cartão não tem nenhuma. */
export const progresso = (s: Subtarefa[]) => (s.length ? Math.round((s.filter((x) => x.feito).length / s.length) * 100) : null);
