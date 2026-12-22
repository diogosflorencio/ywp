import { describe, expect, it } from "vitest";
import { atender } from "../server/api";
import { aConfirmar, custoNoMes } from "../server/metricas";
import type { Env } from "../server/tipos";
import { bancoDeTeste } from "./banco";

const CHAVE = "a".repeat(48);
const OUTRA = "b".repeat(48);

async function montar() {
  const DB = bancoDeTeste();
  const env: Env = { DB, CHAVE_CATALLOGO: CHAVE, CHAVE_AGENNDO: OUTRA };
  await DB.prepare("INSERT INTO pagamentos (id, sistema, data, valor, metodo, cliente) VALUES ('catallogo:1', 'catallogo', '2027-01-05T12:00:00Z', 2990, 'cartao', ?)")
    .bind(JSON.stringify({ email: "Ana@exemplo.com" })).run();
  await DB.prepare("INSERT INTO notas (pagamento_id, status, ambiente, numero, atualizado) VALUES ('catallogo:1', 'emitida', 'producao', '7', '2027-01-05')").run();
  return env;
}
const pedir = (env: Env, chave: string, corpo: unknown) =>
  atender(new Request("https://ywp.test/api/clientes/notas", { method: "POST", headers: { authorization: `Bearer ${chave}` }, body: JSON.stringify(corpo) }), env);

describe("notas para o cliente", () => {
  it("entrega só ao sistema dono do pagamento", async () => {
    const env = await montar();
    const certo = (await (await pedir(env, CHAVE, { email: "ana@exemplo.com" })).json()) as { notas: { numero: string; pagamento: string }[] };
    expect(certo.notas).toMatchObject([{ numero: "7", pagamento: "1" }]);
    const outro = (await (await pedir(env, OUTRA, { email: "ana@exemplo.com" })).json()) as { notas: unknown[] };
    expect(outro.notas).toEqual([]);
  });
  it("recusa sem chave e sem e-mail", async () => {
    const env = await montar();
    expect((await pedir(env, "errada", { email: "ana@exemplo.com" })).status).toBe(401);
    expect((await pedir(env, CHAVE, {})).status).toBe(400);
  });
});

describe("custos que se repetem", () => {
  const dominio = { id: 1, nome: "Domínio", categoria: "Domínios", valor: 4000, periodo: "anual" as const, inicio: "2026-12", fim: null };
  it("pede a confirmação só na renovação", () => {
    expect(aConfirmar([dominio], "2027-06")).toEqual([]);
    expect(aConfirmar([dominio], "2027-12")).toMatchObject([{ mes: "2027-12" }]);
    expect(aConfirmar([{ ...dominio, confirmados: { "2027-12": 4400 } }], "2028-02")).toEqual([]);
  });
  it("usa o valor confirmado", () => {
    expect(custoNoMes({ ...dominio, confirmados: { "2027-12": 4800 } }, "2028-01")).toBe(400);
  });
});

describe("dados do site", () => {
  it("é público e só o operador grava", async () => {
    const env = await montar();
    expect((await atender(new Request("https://ywp.test/api/site"), env)).status).toBe(200);
    expect((await atender(new Request("https://ywp.test/api/site", { method: "POST", body: "{}" }), env)).status).toBe(401);
  });
});
