import type { Banco, Custo, Nota, Pagamento, Resumo } from "./tipos";

type Linha = Omit<Pagamento, "cliente" | "teste"> & { cliente: string; teste: number };

const paraPagamento = (l: Linha): Pagamento => ({
  ...l,
  cliente: { nome: null, documento: null, email: null, endereco: null, ...JSON.parse(l.cliente || "{}") },
  teste: Boolean(l.teste),
});

export const lerPagamentos = async (db: Banco) =>
  (await db.prepare("SELECT * FROM pagamentos ORDER BY data DESC").all<Linha>()).results.map(paraPagamento);

export async function lerPagamento(db: Banco, id: string) {
  const l = await db.prepare("SELECT * FROM pagamentos WHERE id = ?").bind(id).first<Linha>();
  return l ? paraPagamento(l) : null;
}

export const lerNotas = async (db: Banco) => (await db.prepare("SELECT * FROM notas").all<Nota>()).results;

export const lerCustos = async (db: Banco) => (await db.prepare("SELECT * FROM custos ORDER BY categoria, nome").all<Custo>()).results;

/** Último resumo de cada sistema. */
export async function lerResumos(db: Banco): Promise<Resumo[]> {
  const { results } = await db
    .prepare("SELECT r.sistema, r.dados FROM resumos r WHERE r.dia = (SELECT MAX(dia) FROM resumos WHERE sistema = r.sistema)")
    .all<{ sistema: string; dados: string }>();
  return results.map((r) => ({ ...(JSON.parse(r.dados) as Resumo), sistema: r.sistema }));
}

export const lerSincronizacoes = async (db: Banco) =>
  (await db.prepare("SELECT * FROM sincronizacoes").all<{ sistema: string; quando: string; erro: string | null }>()).results;

export async function lerConfig(db: Banco): Promise<Record<string, string | undefined>> {
  const { results } = await db.prepare("SELECT chave, valor FROM config").all<{ chave: string; valor: string }>();
  return Object.fromEntries(results.map((r) => [r.chave, r.valor]));
}

export const gravarConfig = (db: Banco, chave: string, valor: string) =>
  db.prepare("INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor").bind(chave, valor).run();
