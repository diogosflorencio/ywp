// Puxa de cada sistema o resumo e os pagamentos. Um sistema fora do ar não trava os outros.
import { sistemas } from "../src/lib/empresa";
import { gravarFunil } from "./funil";
import { gravarConfig } from "./dados";
import type { Banco, Env, Resumo } from "./tipos";

export type Fonte = { slug: string; nome: string; url: string; chave: string };

// Endereço que responde de fato: um redirecionamento entre domínios perderia a chave no caminho.
const ENDERECOS: Record<string, string> = { catallogo: "https://www.catallogo.com.br" };

/** Entram os sistemas que têm CHAVE_<SISTEMA> configurada. */
export function fontes(env: Env): Fonte[] {
  return sistemas.flatMap((s) => {
    const sufixo = s.slug.toUpperCase().replace(/-/g, "_");
    const chave = env[`CHAVE_${sufixo}`];
    const url = (env[`URL_${sufixo}`] as string | undefined) || ENDERECOS[s.slug] || s.site;
    return typeof chave === "string" && chave && url ? [{ slug: s.slug, nome: s.nome, url: url.replace(/\/$/, ""), chave }] : [];
  });
}

type Recebido = {
  id: string;
  data: string;
  valorCentavos: number;
  estornadoCentavos?: number;
  taxaCentavos?: number | null;
  metodo: string;
  gateway?: string;
  recorrente?: boolean;
  transacao?: string | null;
  plano?: string | null;
  cliente?: unknown;
  teste?: boolean;
};

async function ler<T>(fonte: Fonte, caminho: string, buscar: typeof fetch): Promise<T> {
  const res = await buscar(`${fonte.url}${caminho}`, {
    headers: { authorization: `Bearer ${fonte.chave}`, accept: "application/json" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`${caminho.split("?")[0]} respondeu ${res.status}`);
  return (await res.json()) as T;
}

async function sincronizarFonte(db: Banco, fonte: Fonte, buscar: typeof fetch, agora: Date) {
  const resumo = await ler<Resumo>(fonte, "/api/ywp/resumo", buscar);
  const { pagamentos } = await ler<{ pagamentos: Recebido[] }>(fonte, "/api/ywp/pagamentos", buscar);
  if (!resumo?.assinaturas || !Array.isArray(pagamentos)) throw new Error("resposta em formato inesperado");

  await db
    .prepare("INSERT INTO resumos (sistema, dia, dados) VALUES (?, ?, ?) ON CONFLICT (sistema, dia) DO UPDATE SET dados = excluded.dados")
    .bind(fonte.slug, agora.toISOString().slice(0, 10), JSON.stringify(resumo))
    .run();

  // tudo em uma consulta: uma por pagamento estoura o limite de 50 consultas por chamada do D1 grátis
  const linhas = pagamentos.map((p) => ({
    id: `${fonte.slug}:${p.id}`,
    data: p.data,
    valor: p.valorCentavos,
    estornado: p.estornadoCentavos ?? 0,
    taxa: p.taxaCentavos ?? null,
    metodo: p.metodo,
    plano: p.plano ?? null,
    cliente: JSON.stringify(p.cliente ?? {}),
    teste: p.teste ? 1 : 0,
  }));
  const campo = (nome: string) => `json_extract(value, '$.${nome}')`;
  await db
    .prepare(
      `INSERT INTO pagamentos (id, sistema, data, valor, estornado, taxa, metodo, plano, cliente, teste)
       SELECT ${campo("id")}, ?, ${["data", "valor", "estornado", "taxa", "metodo", "plano", "cliente", "teste"].map(campo).join(", ")}
       FROM json_each(?) WHERE true
       ON CONFLICT (id) DO UPDATE SET valor = excluded.valor, estornado = excluded.estornado,
         taxa = excluded.taxa, plano = excluded.plano, cliente = excluded.cliente`
    )
    .bind(fonte.slug, JSON.stringify(linhas))
    .run();
  // só quem informa o gateway; os outros sistemas continuam como antes
  const gateways = pagamentos
    .filter((p) => p.gateway)
    .map((p) => ({ id: `${fonte.slug}:${p.id}`, gateway: p.gateway, recorrente: p.recorrente === undefined ? null : p.recorrente ? 1 : 0, transacao: p.transacao ?? null }));
  if (gateways.length) {
    await db
      .prepare(
        `INSERT INTO pagamentos_gateway (id, gateway, recorrente, transacao)
         SELECT ${["id", "gateway", "recorrente", "transacao"].map(campo).join(", ")} FROM json_each(?) WHERE true
         ON CONFLICT (id) DO UPDATE SET gateway = excluded.gateway, recorrente = excluded.recorrente, transacao = excluded.transacao`
      )
      .bind(JSON.stringify(gateways))
      .run();
  }
  return pagamentos.length;
}

/** O funil é à parte: se falhar, o dinheiro continua atualizado. Quem ainda não tem a rota responde 404. */
async function sincronizarFunil(db: Banco, fonte: Fonte, buscar: typeof fetch) {
  let falha = "";
  try {
    await gravarFunil(db, fonte.slug, await ler<unknown>(fonte, "/api/ywp/funil", buscar));
  } catch (e) {
    const mensagem = e instanceof Error ? e.message : "falha";
    if (!mensagem.endsWith("respondeu 404")) falha = mensagem;
  }
  await gravarConfig(db, `funil_erro_${fonte.slug}`, falha);
}

export async function sincronizar(env: Env, db: Banco, buscar: typeof fetch = fetch, agora = new Date()) {
  const resultado: { sistema: string; pagamentos: number; erro: string | null }[] = [];
  for (const fonte of fontes(env)) {
    let pagamentos = 0;
    let erro: string | null = null;
    try {
      pagamentos = await sincronizarFonte(db, fonte, buscar, agora);
      await sincronizarFunil(db, fonte, buscar);
    } catch (e) {
      erro = e instanceof Error ? e.message : "falha";
    }
    await db
      .prepare("INSERT INTO sincronizacoes (sistema, quando, erro) VALUES (?, ?, ?) ON CONFLICT (sistema) DO UPDATE SET quando = excluded.quando, erro = excluded.erro")
      .bind(fonte.slug, agora.toISOString(), erro)
      .run();
    resultado.push({ sistema: fonte.slug, pagamentos, erro });
  }
  return resultado;
}
