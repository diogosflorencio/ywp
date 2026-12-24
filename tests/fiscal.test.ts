import { describe, expect, it } from "vitest";
import { lerCentral, mudarCentral } from "../server/fiscal";
import { aliquotaEfetiva, encargosDaGuia, entradas, irrfMensal, mesesDoSimples, noSimples, planoProLabore, multaDeclaracao, perfilVazio, retroativo, riscos, simular, situacaoVista, totais, vencimento, type Pago, type Regra } from "../src/lib/fiscal";
import { bancoDeTeste } from "./banco";

const pago = (id: string, valor: number, data = "2027-02-10T12:00:00Z", metodo = "cartao"): Pago => ({ id, sistema: "catallogo", data, valor, estornado: 0, taxa: 100, metodo, cliente: "x", documento: null, nota: null });

describe("central fiscal", () => {
  it("vence no dia 20 ou no próximo dia útil e calcula multa com piso", () => {
    expect(vencimento("pgdas", "2027-02")).toBe("2027-03-22"); // 20/03/2027 é sábado
    expect(vencimento("defis", "2026")).toBe("2027-03-31");
    expect(multaDeclaracao("pgdas", 0, "2027-01-20", "2027-01-20").cheia).toBe(0);
    expect(multaDeclaracao("pgdas", 0, "2027-01-20", "2027-01-21")).toMatchObject({ meses: 1, cheia: 5000, espontanea: 5000 });
    expect(multaDeclaracao("pgdas", 1_000_000, "2026-01-20", "2027-03-01")).toMatchObject({ cheia: 200_000, espontanea: 100_000 });
    expect(multaDeclaracao("defis", 0, "2027-03-31", "2027-05-01").cheia).toBe(20000);
  });

  it("pula feriado bancário, conta juros como a lei e respeita a multa antiga", () => {
    expect(vencimento("pgdas", "2026-10")).toBe("2026-11-23"); // 20/11 é feriado numa sexta
    expect(vencimento("pgdas", "2025-01")).toBe("2025-02-20");
    expect(vencimento("dctfweb", "2026-11")).toBe("2026-12-30"); // 31/12 não tem expediente
    expect(vencimento("esocial", "2027-01")).toBe("2027-02-15");
    expect(vencimento("carneleao", "2026-03")).toBe("2026-04-30");
    expect(vencimento("defis", "2027")).toBeNull();
    expect(encargosDaGuia(10_000, "2027-01-20", "2027-01-30").juros).toBe(0);
    expect(encargosDaGuia(10_000, "2027-01-20", "2027-02-10").juros).toBe(100);
    expect(encargosDaGuia(10_000, "2027-01-20", "2027-04-10", 0.5).juros).toBe(200);
    expect(retroativo([], ["2025-03"], "2026-03-15")[0]!.a.total).toBe(0);
    expect(retroativo([], ["2025-03"], "2026-04-02")[0]!.a.total).toBe(5000);
  });

  it("aceita só CNPJ e comprovante que fazem sentido, sem supor o que está vazio", async () => {
    const db = bancoDeTeste();
    expect(await mudarCentral(db, "eu", "perfil", { cnpj: "123" })).toContain("14");
    expect(await mudarCentral(db, "eu", "perfil", { cnpj: "12.ABC.345/01DE-35", natureza: "inova" })).toBeNull();
    const c = await lerCentral(db, "2026-12-24");
    expect(c.perfil).toMatchObject({ cnpj: "12ABC34501DE35", simples: "desconhecido", regimeReceita: "desconhecido", abertura: "" });
    const anexo = { alvo: "pgdas:2026-11", nome: "r.pdf", dados: "JVBERi0=" };
    expect(await mudarCentral(db, "eu", "anexo", { ...anexo, nome: "r.exe" })).toContain("PDF");
    expect(await mudarCentral(db, "eu", "anexo", { ...anexo, dados: "PGh0bWw+" })).toContain("extensão");
    expect(await mudarCentral(db, "eu", "anexo", { ...anexo, alvo: "../x" })).toContain("inválido");
    expect(await mudarCentral(db, "eu", "anexo", { ...anexo, dados: "A".repeat(1_000_000) })).toContain("700 KB");
    expect(await mudarCentral(db, "eu", "anexo", anexo)).toBeNull();
    expect((await lerCentral(db, "2026-12-24")).anexos[0]).toMatchObject({ tipo: "application/pdf", tamanho: 5 });
  });

  it("só indica pró-labore quando o INSS dele sai mais barato que o Anexo V", () => {
    const pouco = planoProLabore(100_000, 2027);
    expect(pouco.virada).toBe(201_821);
    expect(pouco.melhor.anexo).toBe("V");
    expect(pouco.sem).toMatchObject({ das: 15_500, total: 15_500, proLabore: 0 });
    expect(pouco.com).toMatchObject({ das: 6_000, proLabore: 174_300, inss: 19_173, irrf: 0 });
    const bastante = planoProLabore(1_000_000, 2027);
    expect(bastante.melhor).toMatchObject({ anexo: "III", proLabore: 280_000, das: 60_000, inss: 30_800, irrf: 0, isento: 260_000 });
    // exemplo da Receita: 4.500 zera com a redução
    expect(irrfMensal(450_000, 49_500)).toBe(0);
    expect(irrfMensal(1_000_000, 93_231)).toBe(Math.round(((1_000_000 - 93_231) * 27.5) / 100) - 90_873);
    expect(vencimento("darf", "2026-11")).toBe("2026-12-18"); // 20/12 é domingo
    expect(vencimento("pgdas", "2026-11")).toBe("2026-12-21");
  });

  it("não cobra do Simples o que é anterior à opção", () => {
    const p = { ...perfilVazio, simples: "sim" as const, simplesDesde: "2027-01-01" };
    expect(mesesDoSimples(p, "2026-12-24")).toEqual([]);
    expect(mesesDoSimples(p, "2027-02-01")).toEqual(["2027-01", "2027-02"]);
    expect(noSimples(p, "2026")).toBe(false);
    expect(noSimples(perfilVazio, "2026-03")).toBe(true);
  });

  it("não chama de vencido o que ninguém marcou como pendente", () => {
    expect(situacaoVista(undefined, "2020-01-01", "2027-01-01")).toBe("desconhecida");
  });

  it("usa a alíquota efetiva e o Fator R, sem descontar taxa da base", () => {
    expect(aliquotaEfetiva("III", 36_000_000)!.efetiva).toBeCloseTo(8.6);
    const s = simular({ receita: 1_000_000, estornos: 0, taxas: 50_000, despesas: 0, proLabore: 280_000, regime: "fator", aliquotaCPF: 0, custosCNPJ: 0 });
    expect(s).toMatchObject({ anexo: "III", base: 1_000_000, imposto: 60_000, inss: 30_800 });
  });

  it("não classifica sozinho, não repete lançamento ligado e ignora transferência própria", () => {
    const lanc = (id: number, tipo: "venda" | "transferencia_propria", pagamentoId = "") => ({ id, data: "2027-02-11", valor: 900, descricao: "pix", meio: "pix" as const, sistema: "", titular: "cpf" as const, tipo, pagamentoId, anulado: false });
    const regra: Regra = { id: 1, sistema: "", metodo: "cartao", de: "", ate: "", titular: "cpf", classe: "", validadoPor: "", observacao: "", ativa: true };
    const semRegra = entradas([pago("a", 1000)], [], [], []);
    expect(semRegra[0]).toMatchObject({ titular: "", classe: "" });
    const lista = entradas([pago("a", 1000)], [lanc(1, "venda", "a"), lanc(2, "transferencia_propria"), lanc(3, "venda")], [regra], []);
    expect(lista).toHaveLength(3);
    expect(totais(lista)).toMatchObject({ receita: 1900, naoReceita: 900, semClasse: 1900 });
    const r = retroativo(lista, ["2027-02"], "2027-04-01")[0]!;
    expect(r.a.total).toBe(5000);
    expect(r.b.imposto).toBe(114);
    expect(riscos({ perfil: perfilVazio, registros: [], entradas: lista, hoje: "2027-04-01" }).every((x) => x.nivel === "potencial")).toBe(true);
  });

  it("grava com histórico, pede quem validou e prova para dar como cumprido, e não apaga", async () => {
    const db = bancoDeTeste();
    const registro = { obrigacao: "pgdas", competencia: "2027-01", situacao: "cumprida" };
    expect(await mudarCentral(db, "eu", "registro", registro)).toContain("comprovante");
    expect(await mudarCentral(db, "eu", "anexo", { alvo: "pgdas:2027-01", nome: "r.pdf", tipo: "application/pdf", dados: "JVBERi0=" })).toBeNull();
    expect(await mudarCentral(db, "eu", "registro", registro)).toBeNull();
    expect(await mudarCentral(db, "eu", "regra", { classe: "pj" })).toContain("validou");
    expect(await mudarCentral(db, "eu", "lancamento", { data: "2027-01-05", valor: 500, descricao: "pix" })).toBeNull();
    await mudarCentral(db, "eu", "anular-lancamento", { id: 1 });
    await mudarCentral(db, "eu", "pergunta", { chave: "regime", resposta: "Simples", respondidoPor: "Contadora" });
    const c = await lerCentral(db, "2027-02-01");
    expect(c.lancamentos).toMatchObject([{ anulado: true }]);
    expect(c.perguntas.find((p) => p.chave === "regime")!.resposta).toBe("Simples");
    expect(c.historico.length).toBe(5);
    expect(c.perfil).toEqual(perfilVazio);
  });
});
