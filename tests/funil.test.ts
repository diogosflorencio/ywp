import { describe, expect, it } from "vitest";
import { conferirFunil, gravarFunil, lerFunil } from "../server/funil";
import { sincronizar } from "../server/sincronizar";
import { alertas, depoisDoClique, separarPelaContagem, type LinhaFunil } from "../src/lib/funil";
import { bancoDeTeste } from "./banco";

const linha = (etapa: string, quantidade: number, dia = "2027-01-10"): LinhaFunil => ({ sistema: "catallogo", dia, etapa, origem: "google", motivo: "", quantidade });
const envio = { etapas: [{ chave: "visita", nome: "Visitou" }], dias: [{ dia: "2027-01-10", etapa: "visita", origem: "google", quantidade: 5 }] };

describe("funil", () => {
  it("descarta o que foge do formato e soma linhas repetidas", () => {
    const { etapas, linhas } = conferirFunil({
      etapas: [...envio.etapas, { chave: "DROP TABLE", nome: "x" }],
      dias: [...envio.dias, ...envio.dias, { dia: "ontem", etapa: "visita", quantidade: 1 }, { dia: "2027-01-10", etapa: "visita", quantidade: -1 }, null],
    });
    expect(etapas).toHaveLength(1);
    expect(linhas).toEqual([{ dia: "2027-01-10", etapa: "visita", origem: "google", motivo: "", quantidade: 10 }]);
    expect(() => conferirFunil({})).toThrow();
  });

  it("receber de novo o mesmo dia troca o total, sem somar", async () => {
    const db = bancoDeTeste();
    await gravarFunil(db, "catallogo", envio);
    await gravarFunil(db, "catallogo", { ...envio, dias: [{ ...envio.dias[0], quantidade: 9 }] });
    const f = await lerFunil(db);
    expect(f.linhas).toMatchObject([{ sistema: "catallogo", quantidade: 9 }]);
    expect(f.etapas.catallogo).toEqual(envio.etapas);
  });

  it("sistema sem a rota não vira erro e não atrapalha os pagamentos", async () => {
    const db = bancoDeTeste();
    const resposta = (funil: number) =>
      (async (url: string) => {
        if (url.endsWith("/funil")) return new Response("{}", { status: funil });
        if (url.endsWith("/resumo")) return Response.json({ assinaturas: {} });
        return Response.json({ pagamentos: [] });
      }) as unknown as typeof fetch;
    const env = { CHAVE_CATALLOGO: "a".repeat(48) };
    expect((await sincronizar(env, db, resposta(404)))[0]!.erro).toBeNull();
    expect((await lerFunil(db)).erros).toEqual({});
    expect((await sincronizar(env, db, resposta(500)))[0]!.erro).toBeNull();
    expect((await lerFunil(db)).erros.catallogo).toContain("500");
  });

  it("não usa nas porcentagens o que é de antes da contagem de visitas", () => {
    const linhas = [linha("conta", 40, "2027-01-01"), linha("visita", 10), linha("conta", 2)];
    const r = separarPelaContagem(linhas, linhas);
    expect(r.inicio).toBe("2027-01-10");
    expect(r.comparaveis.map((l) => l.quantidade)).toEqual([10, 2]);
    expect(r.antes.map((l) => l.quantidade)).toEqual([40]);
    expect(separarPelaContagem([linhas[0]!], [linhas[0]!]).comparaveis).toHaveLength(1);
  });

  it("divide o clique entre quem já tinha conta, conta nova e quem não entrou", () => {
    // conta de antes do primeiro clique fica de fora
    const linhas = [linha("conta", 9, "2027-01-01"), linha("clique", 5), linha("entrou", 4), linha("conta", 1), linha("acesso_cliente", 2)];
    expect(depoisDoClique(linhas, linhas)).toMatchObject({ cliques: 5, criaram: 1, jaTinham: 3, clientes: 2, naoEntrou: 1 });
    const semEntrada = [linha("clique", 2), linha("conta", 1)];
    expect(depoisDoClique(semEntrada, semEntrada)).toMatchObject({ jaTinham: 0, criaram: 0, naoEntrou: 2 });
    // mais contas no banco do que cliques: não vira número negativo nem passa de quem entrou
    const sobrando = [linha("clique", 6), linha("entrou", 5), linha("conta", 8)];
    expect(depoisDoClique(sobrando, sobrando)).toMatchObject({ jaTinham: 0, criaram: 5, naoEntrou: 1 });
    // com o acesso marcado, ele vale mesmo com muitas contas no banco
    const marcado = [linha("clique", 6), linha("entrou", 5), linha("conta", 8), linha("acesso", 2)];
    expect(depoisDoClique(marcado, marcado)).toMatchObject({ jaTinham: 2, criaram: 3, naoEntrou: 1 });
    expect(depoisDoClique([], [])).toBeNull();
  });

  it("avisa quando muitos clicam em entrar e poucos entram", () => {
    expect(alertas([linha("clique", 12), linha("entrou", 2)], "2027-01-11")).toEqual([{ sistema: "catallogo", cliques: 12, entradas: 2 }]);
    expect(alertas([linha("clique", 12), linha("entrou", 8)], "2027-01-11")).toEqual([]);
    expect(alertas([linha("clique", 9)], "2027-01-11")).toEqual([]);
    expect(alertas([linha("clique", 50, "2027-01-01")], "2027-01-11")).toEqual([]);
  });
});
