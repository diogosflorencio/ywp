import type { Banco, Custo, Nota, Pagamento, Resumo } from "./tipos";

type Linha = Omit<Pagamento, "cliente" | "teste"> & { cliente: string; teste: number };

/** Histórico gravado antes do campo existir: só o que o próprio código do pagamento deixa claro. */
function deduzirGateway({ id, metodo }: { id: string; metodo: string }) {
  const origem = id.slice(id.indexOf(":") + 1);
  if (origem.startsWith("abacate_")) return "abacatepay";
  if (origem.startsWith("manual_") || metodo === "manual") return "manual";
  return /^(ch|py|pi|in)_/.test(origem) ? "stripe" : "";
}

const COM_GATEWAY = "SELECT p.*, g.gateway FROM pagamentos p LEFT JOIN pagamentos_gateway g ON g.id = p.id";

const paraPagamento = (l: Linha): Pagamento => ({
  ...l,
  gateway: l.gateway || deduzirGateway(l),
  cliente: { nome: null, documento: null, email: null, endereco: null, ...JSON.parse(l.cliente || "{}") },
  teste: Boolean(l.teste),
});

export const lerPagamentos = async (db: Banco) =>
  (await db.prepare(`${COM_GATEWAY} ORDER BY p.data DESC`).all<Linha>()).results.map(paraPagamento);

export async function lerPagamento(db: Banco, id: string) {
  const l = await db.prepare(`${COM_GATEWAY} WHERE p.id = ?`).bind(id).first<Linha>();
  return l ? paraPagamento(l) : null;
}

export const lerNotas = async (db: Banco) => (await db.prepare("SELECT * FROM notas").all<Nota>()).results;

export async function lerCustos(db: Banco): Promise<Custo[]> {
  const custos = (await db.prepare("SELECT * FROM custos ORDER BY categoria, nome").all<Custo>()).results;
  const meses = (await db.prepare("SELECT * FROM custos_meses").all<{ custo_id: number; mes: string; valor: number }>()).results;
  return custos.map((c) => ({ ...c, confirmados: Object.fromEntries(meses.filter((m) => m.custo_id === c.id).map((m) => [m.mes, m.valor])) }));
}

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
