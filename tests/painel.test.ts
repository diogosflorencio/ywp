import { beforeEach, describe, expect, it, vi } from "vitest";
import { bancoDeTeste } from "./banco";
import { atender } from "../server/api";
import { gravarConfig, lerPagamento } from "../server/dados";
import { calcular, custoNoMes } from "../server/metricas";
import { b64url, conferirGoogle, criarSessao, lerSessao } from "../server/sessao";
import { fontes, sincronizar } from "../server/sincronizar";
import type { Banco, Custo, Env, Pagamento, Resumo } from "../server/tipos";

const OPERADOR = "dono@exemplo.com";
let db: Banco;
let env: Env;

beforeEach(() => {
  db = bancoDeTeste();
  env = { DB: db, GOOGLE_CLIENT_ID: "cliente", OPERADOR_EMAIL: OPERADOR, SESSAO_SEGREDO: "s".repeat(32), CRON_SEGREDO: "c".repeat(32) };
});

const req = async (caminho: string, opcoes: { method?: string; body?: unknown; logado?: boolean; headers?: Record<string, string> } = {}) => {
  const headers: Record<string, string> = { ...opcoes.headers };
  if (opcoes.logado !== false) headers.cookie = (await criarSessao(env, OPERADOR)).split(";")[0]!;
  return new Request(`https://ywp.test/api/${caminho}`, { method: opcoes.method ?? "GET", headers, body: opcoes.body ? JSON.stringify(opcoes.body) : undefined });
};

/** Token no formato do Google, assinado com uma chave nossa. */
async function tokenGoogle(dados: Record<string, unknown>) {
  const par = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const cabecalho = b64url(JSON.stringify({ alg: "RS256", kid: "k1" }));
  const corpo = b64url(JSON.stringify({ iss: "https://accounts.google.com", aud: "cliente", exp: Date.now() / 1000 + 600, email: OPERADOR, email_verified: true, ...dados }));
  const assinatura = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", par.privateKey, new TextEncoder().encode(`${cabecalho}.${corpo}`));
  const jwk = { ...(await crypto.subtle.exportKey("jwk", par.publicKey)), kid: "k1" };
  return { token: `${cabecalho}.${corpo}.${b64url(assinatura)}`, buscar: (async () => Response.json({ keys: [jwk] })) as typeof fetch };
}

describe("login do operador", () => {
  it("só a conta operadora, com token válido e para este site", async () => {
    const certo = await tokenGoogle({});
    expect(await conferirGoogle(env, certo.token, certo.buscar)).toBe(OPERADOR);
    for (const ruim of [{ email: "outra@exemplo.com" }, { aud: "outro-site" }, { exp: 1 }, { email_verified: false }, { iss: "https://mal.example" }]) {
      const t = await tokenGoogle(ruim);
      expect(await conferirGoogle(env, t.token, t.buscar)).toBeNull();
    }
    // assinado por outra chave
    const outro = await tokenGoogle({});
    expect(await conferirGoogle(env, certo.token, outro.buscar)).toBeNull();
  });

  it("cookie adulterado, vencido ou de ex-operador não vale", async () => {
    const cookie = (await criarSessao(env, OPERADOR)).split(";")[0]!;
    const com = (c: string) => new Request("https://ywp.test/", { headers: { cookie: c } });
    expect(await lerSessao(env, com(cookie))).toBe(OPERADOR);
    expect(await lerSessao(env, com(cookie.slice(0, -3) + "aaa"))).toBeNull();
    expect(await lerSessao(env, com(cookie), Date.now() + 8 * 86400_000)).toBeNull();
    expect(await lerSessao({ ...env, OPERADOR_EMAIL: "novo@exemplo.com" }, com(cookie))).toBeNull();
  });

  it("sem sessão, nenhuma rota entrega ou grava nada", async () => {
    for (const [method, rota] of [["GET", "painel"], ["GET", "notas"], ["GET", "custos"], ["POST", "custos"], ["POST", "config"], ["POST", "sincronizar"], ["POST", "notas/a/emitir"], ["GET", "notas/a/pdf"], ["GET", "auth/eu"]]) {
      expect((await atender(await req(rota!, { method, logado: false }), env)).status, `${method} ${rota}`).toBe(401);
    }
  });

  it("pedido vindo de outro site é recusado, mesmo com sessão", async () => {
    const r = await req("custos", { method: "POST", body: {}, headers: { origin: "https://outro.example" } });
    expect((await atender(r, env)).status).toBe(403);
  });

  it("sem configuração, o login não abre", async () => {
    env.SESSAO_SEGREDO = "curto";
    const r = await atender(new Request("https://ywp.test/api/auth/config"), env);
    expect(await r.json()).toMatchObject({ configurado: false });
    expect((await atender(await req("painel"), env)).status).toBe(401);
  });

  it("a sincronização agendada entra com o segredo dela, e só nela", async () => {
    const com = { authorization: `Bearer ${env.CRON_SEGREDO}` };
    expect((await atender(await req("sincronizar", { method: "POST", logado: false, headers: com }), env)).status).toBe(200);
    expect((await atender(await req("painel", { logado: false, headers: com }), env)).status).toBe(401);
  });
});

const resumo = (extra: Partial<Resumo["assinaturas"]> = {}): Resumo => ({
  sistema: "catallogo",
  geradoEm: "2026-12-22T00:00:00Z",
  usuarios: { total: 100, novos30d: 8, porPlano: {} },
  assinaturas: { ativas: 10, mensais: 9, anuais: 1, mrrCentavos: 30000, atrasadas: 1, cancelamentoAgendado: 0, novas30d: 3, canceladas30d: 1, porMes: [], ...extra },
});

const pagamento = (extra: Record<string, unknown> = {}) => ({
  id: "ch_1", data: "2026-12-10T12:00:00Z", valorCentavos: 2990, estornadoCentavos: 0, taxaCentavos: 56, metodo: "pix",
  cliente: { nome: "Ana Lima", documento: "52998224725", email: "ana@exemplo.com", endereco: null }, teste: false, ...extra,
});

const sistemaNoAr = (lista = [pagamento()]) =>
  vi.fn(async (url: string | URL | Request) => Response.json(String(url).endsWith("/resumo") ? resumo() : { pagamentos: lista })) as unknown as typeof fetch;

describe("sincronização", () => {
  beforeEach(() => {
    env.CHAVE_CATALLOGO = "x".repeat(40);
  });

  it("só entram os sistemas com chave, no endereço que responde", () => {
    expect(fontes(env).map((f) => [f.slug, f.url])).toEqual([["catallogo", "https://www.catallogo.com.br"]]);
  });

  it("muitos pagamentos entram em uma consulta só, por causa do limite do D1", async () => {
    const lista = Array.from({ length: 300 }, (_, i) => pagamento({ id: `ch_${i}`, plano: i % 2 ? "pro" : null, taxaCentavos: null }));
    const preparar = vi.spyOn(db, "prepare");
    const [r] = await sincronizar(env, db, sistemaNoAr(lista));
    expect(r).toMatchObject({ pagamentos: 300, erro: null });
    expect(preparar.mock.calls.length).toBeLessThan(10);
    expect(await lerPagamento(db, "catallogo:ch_299")).toMatchObject({ valor: 2990, taxa: null, plano: "pro", cliente: { nome: "Ana Lima" } });
  });

  it("repetir não duplica, e estorno atualiza o valor", async () => {
    await sincronizar(env, db, sistemaNoAr());
    await sincronizar(env, db, sistemaNoAr([pagamento({ estornadoCentavos: 2990 })]));
    expect((await lerPagamento(db, "catallogo:ch_1"))?.estornado).toBe(2990);
    const painel = await (await atender(await req("painel"), env)).json();
    expect(painel.assinaturas).toMatchObject({ mrr: 30000, ativas: 10, usuarios: 100 });
  });

  it("um sistema fora do ar registra o erro e não apaga o que já havia", async () => {
    await sincronizar(env, db, sistemaNoAr());
    const [r] = await sincronizar(env, db, (async () => new Response("", { status: 500 })) as typeof fetch);
    expect(r?.erro).toContain("500");
    expect(await lerPagamento(db, "catallogo:ch_1")).not.toBeNull();
    const painel = await (await atender(await req("painel"), env)).json();
    expect(painel.sincronizacoes[0].erro).toContain("500");
  });
});

describe("gateways", () => {
  beforeEach(() => {
    env.CHAVE_CATALLOGO = "x".repeat(40);
  });

  it("guarda o gateway, deduz só o que o código deixa claro e não duplica", async () => {
    const lista = [
      pagamento({ id: "ch_1", metodo: "cartao" }),
      pagamento({ id: "abacate_7", gateway: "abacatepay", recorrente: true, transacao: "bill_7", taxaCentavos: null }),
      pagamento({ id: "99", gateway: undefined }),
    ];
    await sincronizar(env, db, sistemaNoAr(lista));
    await sincronizar(env, db, sistemaNoAr(lista));
    expect((await lerPagamento(db, "catallogo:ch_1"))?.gateway).toBe("stripe");
    expect((await lerPagamento(db, "catallogo:abacate_7"))).toMatchObject({ gateway: "abacatepay", taxa: null });
    expect((await lerPagamento(db, "catallogo:99"))?.gateway).toBe("");
    const painel = await (await atender(await req("painel"), env)).json();
    const recortes = painel.historico.flatMap((m: { recortes: unknown[] }) => m.recortes);
    expect(recortes).toHaveLength(3);
    expect(recortes).toContainEqual(expect.objectContaining({ gateway: "abacatepay", bruto: 2990, tarifa: 0, semTarifa: 1, liquido: 2990 }));
    expect(painel.recebimentos).toEqual([]);
  });

  it("a planilha da carteira antiga traz só a Stripe e não vira fórmula", async () => {
    await sincronizar(env, db, sistemaNoAr([
      pagamento({ id: "ch_1", cliente: { nome: "=SOMA(A1)", documento: null, email: null, endereco: null } }),
      pagamento({ id: "abacate_2", gateway: "abacatepay" }),
    ]));
    const r = await atender(await req("carteira.csv"), env);
    const csv = await r.text();
    expect(r.headers.get("content-type")).toContain("text/csv");
    expect(csv).toContain("catallogo:ch_1");
    expect(csv).not.toContain("abacate_2");
    expect(csv).toContain(`"'=SOMA(A1)"`);
  });
});

describe("MRR das duas origens", () => {
  it("soma o recorrente da AbacatePay e deixa o pré-pago de fora", () => {
    const abacate = { recurring: { subscribers: 2, monthlyCents: 5000 }, prepaid: { subscribers: 4, monthlyCents: 9000 } };
    const recebimentos = { days: 30, rows: [], legacy: { subscribers: 0, byPlan: {}, monthlyCents: 0, received30Cents: 0 }, cardToSettleCents: 0, abacate };
    const d = calcular({ pagamentos: [], custos: [], resumos: [{ ...resumo(), recebimentos }], config: {}, agora: new Date("2026-12-24T12:00:00Z") });
    expect(d.assinaturas).toMatchObject({ mrr: 35000, ativas: 12 });
    expect(d.sistemas.find((s) => s.slug === "catallogo")).toMatchObject({ mrr: 35000, assinantes: 12 });
  });
});

describe("contas do painel", () => {
  const p = (data: string, valor: number, extra: Partial<Pagamento> = {}): Pagamento => ({
    id: data + valor, sistema: "catallogo", data, valor, estornado: 0, taxa: 0, metodo: "pix", gateway: "manual", plano: null,
    cliente: { nome: null, documento: null, email: null, endereco: null }, teste: false, ...extra,
  });
  const custo = (extra: Partial<Custo>): Custo => ({ id: 1, nome: "x", categoria: "Infra", valor: 12000, periodo: "mensal", inicio: "2026-01", fim: null, ...extra });

  it("custo anual dividido por 12, gasto único só no mês, encerrado para de contar", () => {
    expect(custoNoMes(custo({ periodo: "anual" }), "2026-12")).toBe(1000);
    expect(custoNoMes(custo({ periodo: "unico", inicio: "2026-12" }), "2026-11")).toBe(0);
    expect(custoNoMes(custo({ fim: "2026-10" }), "2026-11")).toBe(0);
  });

  it("mês no fuso do Brasil, sem estornos nem testes, com imposto e sobra", () => {
    const d = calcular({
      pagamentos: [
        p("2026-12-01T02:00:00Z", 1000), // ainda é novembro em Brasília
        p("2026-12-10T12:00:00Z", 10000, { estornado: 2000, taxa: 100 }),
        p("2026-12-11T12:00:00Z", 99999, { teste: true }),
      ],
      custos: [custo({ valor: 500 })],
      resumos: [resumo({ porMes: [{ mes: "2026-09", novas: 4, canceladas: 1 }, { mes: "2026-10", novas: 2, canceladas: 0 }, { mes: "2026-11", novas: 1, canceladas: 0 }] })],
      config: { aliquota_imposto: "10" },
      agora: new Date("2026-12-22T12:00:00Z"),
    });
    expect(d.mes).toMatchObject({ receita: 8000, taxas: 100, imposto: 800, custos: 500, sobra: 6600 });
    expect(d.porMes.at(-2)!.receita).toBe(1000);
    // saldo médio de 2 por mês sobre 10 ativas, ticket de R$ 30
    expect(d.previsao[0]).toMatchObject({ mes: "2027-01", assinantes: 12, receita: 36000 });
    expect(d.assinaturas).toMatchObject({ ticket: 3000, churn: 1 / 11 });
  });

  it("sem nenhum dado, não quebra nem divide por zero", () => {
    const d = calcular({ pagamentos: [], custos: [], resumos: [], config: {}, agora: new Date() });
    expect(d.assinaturas).toMatchObject({ mrr: 0, ticket: 0, churn: 0, valorPorCliente: null, conversao: 0 });
    expect(d.mes.crescimento).toBeNull();
  });
});

describe("lista de notas e custos", () => {
  beforeEach(async () => {
    env.CHAVE_CATALLOGO = "x".repeat(40);
    await sincronizar(env, db, sistemaNoAr());
  });

  it("a lista esconde o CPF e não devolve o endereço", async () => {
    const corpo = await (await atender(await req("notas"), env)).text();
    expect(corpo).not.toContain("52998224725");
    expect(corpo).toContain("***.982.247-**");
    expect(corpo).not.toContain("endereco");
  });

  it("custos: valida antes de gravar", async () => {
    const mandar = async (body: unknown) => (await atender(await req("custos", { method: "POST", body }), env)).status;
    expect(await mandar({ nome: "Supabase", categoria: "Infra", valor: -1, periodo: "mensal", inicio: "2026-12" })).toBe(400);
    expect(await mandar({ nome: "Supabase", categoria: "Infra", valor: 13800, periodo: "mensal", inicio: "2026-13" })).toBe(400);
    expect(await mandar({ nome: "Supabase", categoria: "Infra", valor: 13800, periodo: "mensal", inicio: "2026-12" })).toBe(200);
  });
});
