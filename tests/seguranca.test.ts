import { describe, expect, it } from "vitest";
import { atender } from "../server/api";
import { COOKIE, criarSessao } from "../server/sessao";
import type { Env } from "../server/tipos";
import { bancoDeTeste } from "./banco";

const CHAVE = "a".repeat(48);
const base: Env = { GOOGLE_CLIENT_ID: "id.apps.googleusercontent.com", OPERADOR_EMAIL: "operador@exemplo.test", SESSAO_SEGREDO: "s".repeat(40) };
const montar = (mais: Partial<Env> = {}): Env => ({ ...base, DB: bancoDeTeste(), CHAVE_CATALLOGO: CHAVE, ...mais });
const chamar = (env: Env, caminho: string, init: RequestInit = {}) => atender(new Request(`https://ywp.test/api/${caminho}`, init), env);
const sessao = async (env: Env, email = base.OPERADOR_EMAIL!, quando?: number) => (await criarSessao(env, email, quando)).split(";")[0]!;

const PROTEGIDAS: [string, string][] = [
  ["GET", "painel"], ["GET", "notas"], ["GET", "custos"], ["GET", "planos"], ["GET", "funil"], ["GET", "auth/eu"], ["GET", "empresa"], ["POST", "empresa"],
  ["GET", "notas/catallogo:1/xml"], ["POST", "sincronizar"], ["POST", "site"], ["POST", "config"],
  ["POST", "custos"], ["POST", "custos/1/confirmar"], ["DELETE", "custos/1"], ["POST", "planos/cartao"],
  ["POST", "planos/apagar-cartao"], ["POST", "notas/catallogo:1/emitir"], ["POST", "notas/catallogo:1/cancelar"],
  ["GET", "carteira.csv"], ["GET", "fiscal"], ["GET", "fiscal/anexo/1"], ["POST", "fiscal/perfil"], ["POST", "fiscal/anexo"],
];

describe("sessão do operador", () => {
  it.each(PROTEGIDAS)("%s %s exige sessão", async (method, caminho) => {
    const env = montar();
    expect((await chamar(env, caminho, { method })).status).toBe(401);
    // a chave de um sistema não abre o painel
    expect((await chamar(env, caminho, { method, headers: { authorization: `Bearer ${CHAVE}` } })).status).toBe(401);
  });

  it("recusa cookie adulterado, vencido, de outra conta ou assinado com outro segredo", async () => {
    const env = montar();
    const ruins = [
      `${await sessao(env)}x`,
      `${COOKIE}=abc.def`,
      await sessao(env, "outro@exemplo.test"),
      await sessao(env, base.OPERADOR_EMAIL, Date.now() - 8 * 86400_000),
      await sessao({ ...env, SESSAO_SEGREDO: "t".repeat(40) }),
    ];
    for (const cookie of ruins) expect((await chamar(env, "custos", { headers: { cookie } })).status).toBe(401);
    expect((await chamar(env, "custos", { headers: { cookie: await sessao(env) } })).status).toBe(200);
  });

  it("recusa gravação vinda de outra origem, mesmo com sessão", async () => {
    const env = montar();
    const r = await chamar(env, "planos/coluna", { method: "POST", headers: { cookie: await sessao(env), origin: "https://outro.test" }, body: JSON.stringify({ nome: "x" }) });
    expect(r.status).toBe(403);
  });

  it("não aceita segredo de sessão ou de agendamento curto", async () => {
    expect((await chamar(montar({ SESSAO_SEGREDO: "curto" }), "custos", { headers: { cookie: `${COOKIE}=a.b` } })).status).toBe(401);
    const env = montar({ CRON_SEGREDO: "curto" });
    expect((await chamar(env, "sincronizar", { method: "POST", headers: { authorization: "Bearer curto" } })).status).toBe(401);
  });

  it("o retorno do Google exige o mesmo g_csrf_token no cookie e no formulário", async () => {
    const env = montar();
    const r = await chamar(env, "auth/google/retorno", { method: "POST", headers: { cookie: "g_csrf_token=um" }, body: "g_csrf_token=outro&credential=x.y.z" });
    expect(r.headers.get("location")).toBe("/login/?erro=tente");
    expect(r.headers.get("set-cookie")).toBeNull();
  });
});

describe("notas para os sistemas", () => {
  const pedir = (env: Env, chave: string, caminho = "clientes/notas", corpo: unknown = { email: "ana@exemplo.test" }) =>
    chamar(env, caminho, { method: "POST", headers: { authorization: `Bearer ${chave}` }, body: JSON.stringify(corpo) });

  it("recusa chave curta, ausente ou vazia", async () => {
    expect((await pedir(montar({ CHAVE_CATALLOGO: "curta" }), "curta")).status).toBe(401);
    expect((await pedir(montar({ CHAVE_CATALLOGO: undefined }), "undefined")).status).toBe(401);
    expect((await pedir(montar(), "")).status).toBe(401);
  });

  it("não entrega nota de outro e-mail, nota de teste nem XML alheio", async () => {
    const env = montar();
    const db = env.DB!;
    for (const [id, ambiente] of [["1", "producao"], ["2", "teste"]]) {
      await db.prepare("INSERT INTO pagamentos (id, sistema, data, valor, metodo, cliente) VALUES (?, 'catallogo', '2027-01-05T12:00:00Z', 2990, 'cartao', ?)")
        .bind(`catallogo:${id}`, JSON.stringify({ email: "ana@exemplo.test" })).run();
      await db.prepare("INSERT INTO notas (pagamento_id, status, ambiente, numero, atualizado) VALUES (?, 'emitida', ?, ?, '2027-01-05')")
        .bind(`catallogo:${id}`, ambiente, id).run();
    }
    const minhas = (await (await pedir(env, CHAVE)).json()) as { notas: { numero: string }[] };
    expect(minhas.notas.map((n) => n.numero)).toEqual(["1"]);
    expect(await (await pedir(env, CHAVE, "clientes/notas", { email: "bia@exemplo.test" })).json()).toEqual({ notas: [] });
    expect((await pedir(env, CHAVE, "clientes/notas/xml", { email: "bia@exemplo.test", pagamento: "1" })).status).toBe(404);
    expect((await pedir(env, CHAVE, "clientes/notas/xml", { email: "ana@exemplo.test", pagamento: "2" })).status).toBe(404);
  });
});

describe("entradas e respostas", () => {
  it("a rota pública devolve só o que a página mostra, mesmo se gravarem campos a mais", async () => {
    const env = montar();
    const cookie = await sessao(env);
    await chamar(env, "site", { method: "POST", headers: { cookie }, body: JSON.stringify({ segredo: "x", redes: { instagram: "javascript:alert(1)", outra: "https://a.test" }, pessoas: { Invasor: 3 } }) });
    const publico = (await (await chamar(env, "site")).json()) as { redes: object; pessoas: object };
    expect(Object.keys(publico).sort()).toEqual(["numeros", "pessoas", "redes", "textos"]);
    expect(publico.redes).toEqual({});
    expect(publico.pessoas).not.toHaveProperty("Invasor");
    expect(JSON.stringify(publico)).not.toContain(CHAVE);
  });

  it("corpo ou endereço estranho não derruba o servidor", async () => {
    const env = montar();
    const cookie = await sessao(env);
    for (const caminho of ["site", "config", "custos", "planos/cartao", "custos/1/confirmar"]) {
      for (const body of ["null", "[1]", "{{", '"a"']) {
        expect((await chamar(env, caminho, { method: "POST", headers: { cookie }, body })).status).toBeLessThan(500);
      }
    }
    expect((await chamar(env, "clientes/notas", { method: "POST", headers: { authorization: `Bearer ${CHAVE}` }, body: "null" })).status).toBe(400);
    expect((await chamar(env, "%E0%A4%A")).status).toBe(400);
  });
});
