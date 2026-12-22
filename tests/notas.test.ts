import { beforeEach, describe, expect, it } from "vitest";
import { gunzipSync, gzipSync } from "node:zlib";
import { DOMParser } from "@xmldom/xmldom";
import { SignedXml } from "xml-crypto";
import { bancoDeTeste } from "./banco";
import { atender } from "../server/api";
import { gravarConfig, lerNotas, lerPagamento } from "../server/dados";
import { cancelar, emitir, faltaParaEmitir, rodada } from "../server/notas";
import { criarSessao } from "../server/sessao";
import type { Banco, Env } from "../server/tipos";

const CHAVE = "3".repeat(50);
const par = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const pem = (tipo: string, der: ArrayBuffer) => `-----BEGIN ${tipo}-----\n${Buffer.from(der).toString("base64").replace(/.{64}/g, "$&\n")}\n-----END ${tipo}-----`;
const PRIVADA = pem("PRIVATE KEY", await crypto.subtle.exportKey("pkcs8", par.privateKey));
const PUBLICA = pem("PUBLIC KEY", await crypto.subtle.exportKey("spki", par.publicKey));

type Chamada = { url: string; metodo: string; xml: string | null };
let db: Banco;
let env: Env;
let chamadas: Chamada[];
let governo: (c: Chamada) => Response;

const comprimido = (xml: string) => gzipSync(xml).toString("base64");
const NOTA = `<NFSe><infNFSe><nNFSe>42</nNFSe></infNFSe></NFSe>`;
const aceita = (c: Chamada) => {
  if (c.metodo === "POST" && c.url.endsWith("/nfse")) return Response.json({ chaveAcesso: CHAVE, nfseXmlGZipB64: comprimido(NOTA) }, { status: 201 });
  if (c.url.includes("/eventos")) return Response.json({}, { status: c.metodo === "POST" ? 201 : 404 });
  if (c.url.includes("/dps/")) return Response.json({}, { status: 404 });
  return Response.json({ nfseXmlGZipB64: comprimido(NOTA) });
};

beforeEach(async () => {
  db = bancoDeTeste();
  chamadas = [];
  governo = aceita;
  const mtls = async (url: unknown, init?: RequestInit) => {
    const corpo = init?.body ? (JSON.parse(init.body as string) as Record<string, string>) : null;
    const b64 = corpo?.dpsXmlGZipB64 ?? corpo?.pedidoRegistroEventoXmlGZipB64;
    const c = { url: String(url), metodo: init?.method ?? "GET", xml: b64 ? gunzipSync(Buffer.from(b64, "base64")).toString() : null };
    chamadas.push(c);
    return governo(c);
  };
  env = {
    DB: db, GOOGLE_CLIENT_ID: "cliente", OPERADOR_EMAIL: "dono@exemplo.com", SESSAO_SEGREDO: "s".repeat(32),
    NFSE_AMBIENTE: "producao", NFSE_MTLS: { fetch: mtls as unknown as typeof fetch }, NFSE_CHAVE_PRIVADA: PRIVADA,
    NFSE_CERTIFICADO: "-----BEGIN CERTIFICATE-----\nQUJD\n-----END CERTIFICATE-----", NFSE_MUNICIPIO: "3550308", NFSE_PERCENTUAL_SIMPLES: "6",
  };
  await db.prepare("INSERT INTO pagamentos (id, sistema, data, valor, metodo, cliente) VALUES (?, 'catallogo', '2026-12-10T12:00:00Z', 2990, 'card', ?)")
    .bind("catallogo:ch_1", JSON.stringify({ nome: "Ana & João 🎉 Lima", documento: "529.982.247-25", email: "ana@exemplo.com", endereco: null })).run();
});

const pagamento = async () => (await lerPagamento(db, "catallogo:ch_1"))!;
const emite = async (opcoes = {}) => emitir(env, db, await pagamento(), opcoes);
const nota = async () => (await lerNotas(db))[0]!;
const envios = () => chamadas.filter((c) => c.metodo === "POST" && c.url.endsWith("/nfse"));
const envelhecer = () => db.prepare("UPDATE notas SET atualizado = '2026-01-01T00:00:00Z'").run();

/** Confere a assinatura com uma biblioteca de fora, que refaz a canonicalização por conta própria. */
function assinaturaConfere(xml: string) {
  const assinatura = new DOMParser().parseFromString(xml, "text/xml").getElementsByTagName("Signature")[0]!;
  const conferidor = new SignedXml({ publicCert: PUBLICA });
  conferidor.loadSignature(assinatura as unknown as Node);
  try {
    return conferidor.checkSignature(xml);
  } catch {
    return false;
  }
}

describe("DPS enviada ao governo", () => {
  it.each(["sha1", "sha256"])("sai assinada de verdade (%s), e alterar um centavo quebra a assinatura", async (alg) => {
    env.NFSE_ASSINATURA = alg;
    expect((await emite()).ok).toBe(true);
    const xml = envios()[0]!.xml!;
    expect(assinaturaConfere(xml)).toBe(true);
    expect(assinaturaConfere(xml.replace("<vServ>29.90</vServ>", "<vServ>29.91</vServ>"))).toBe(false);
    expect(xml).toContain(alg === "sha1" ? "xmldsig#rsa-sha1" : "rsa-sha256");
    expect(xml).not.toContain("ds:");
  });

  it("leva Id, ordem dos campos e valores certos", async () => {
    await emite();
    const [envio] = envios();
    expect(envio!.url).toBe("https://sefin.nfse.gov.br/v2/nfse");
    const xml = envio!.xml!;
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?><DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.02">');
    expect(xml).toContain('<infDPS Id="DPS355030826490179200015800001000000000000001">');
    const filhos = new DOMParser().parseFromString(xml, "text/xml").getElementsByTagName("infDPS")[0]!.childNodes;
    const campos = Array.from({ length: filhos.length }, (_, i) => filhos[i]!.nodeName);
    expect(campos).toEqual(["tpAmb", "dhEmi", "verAplic", "serie", "nDPS", "dCompet", "tpEmit", "finNFSe", "cLocEmi", "prest", "toma", "indDest", "serv", "valores"]);
    expect(xml).toContain("<tpAmb>1</tpAmb>");
    expect(xml).toMatch(/<dhEmi>\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-03:00<\/dhEmi>/);
    expect(xml).toContain("<dCompet>2026-12-10</dCompet>");
    expect(xml).toContain("<prest><CNPJ>64901792000158</CNPJ><regTrib><opSimpNac>3</opSimpNac><regApTribSN>1</regApTribSN><regEspTrib>0</regEspTrib></regTrib></prest>");
    expect(xml).toContain("<toma><CPF>52998224725</CPF><xNome>Ana &amp; João Lima</xNome><email>ana@exemplo.com</email></toma>");
    expect(xml).toContain("<cTribNac>010501</cTribNac>");
    expect(xml).toContain("<totTrib><pTotTribSN>6.00</pTotTribSN></totTrib>");
    expect(xml).not.toContain("pAliq");
    expect(xml).not.toContain("IBSCBS");
    expect(await nota()).toMatchObject({ status: "emitida", ref: CHAVE, numero: "42", numero_dps: 1 });
  });

  it("ISS e IBS/CBS só vão quando configurados; sem identificar não leva o cliente", async () => {
    Object.assign(env, { NFSE_ALIQUOTA_ISS: "2", NFSE_IBSCBS_CST: "000", NFSE_IBSCBS_CLASSE: "000001", NFSE_INDICADOR_OPERACAO: "100301" });
    await emite({ semIdentificar: true });
    const xml = envios()[0]!.xml!;
    expect(xml).toContain("<pAliq>2.00</pAliq>");
    expect(xml).toContain("</valores><IBSCBS><cIndOp>100301</cIndOp><valores><trib><CST>000</CST><cClassTrib>000001</cClassTrib></trib></valores></IBSCBS></infDPS>");
    expect(xml).not.toContain("<toma>");
    expect(assinaturaConfere(xml)).toBe(true);
  });
});

describe("não emite em dobro", () => {
  it("dois cliques ao mesmo tempo geram um envio só", async () => {
    const [a, b] = await Promise.all([emite(), emite()]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    expect(envios()).toHaveLength(1);
    expect((await emite()).ok).toBe(false);
  });

  it("sem resposta: fica em andamento, e depois consulta o governo antes de reenviar", async () => {
    governo = () => {
      throw new Error("tempo esgotado");
    };
    expect((await emite()).erro).toBe("tempo esgotado");
    expect(await nota()).toMatchObject({ status: "processando", ref: null, numero_dps: 1 });
    expect((await emite()).ok).toBe(false); // ainda recente
    await envelhecer();
    chamadas = [];
    governo = (c) => (c.url.includes("/dps/") ? Response.json({ chaveAcesso: CHAVE }) : aceita(c));
    expect((await emite()).ok).toBe(true);
    expect(envios()).toHaveLength(0);
    expect(chamadas[0]!.url).toBe("https://sefin.nfse.gov.br/v2/dps/355030826490179200015800001000000000000001");
    expect(await nota()).toMatchObject({ status: "emitida", ref: CHAVE, numero: "42" });
  });

  it("erro 500 não vira recusa: continua em andamento", async () => {
    governo = () => Response.json({}, { status: 500 });
    expect((await emite()).ok).toBe(false);
    expect(await nota()).toMatchObject({ status: "processando" });
  });

  it("recusa fica registrada e a nova tentativa usa o mesmo número", async () => {
    governo = () => Response.json({ erros: [{ Codigo: "E0312", Descricao: "Código de serviço inválido" }] }, { status: 400 });
    expect((await emite()).erro).toBe("400: E0312 Código de serviço inválido");
    expect(await nota()).toMatchObject({ status: "erro", numero_dps: 1 });
    governo = aceita;
    expect((await emite()).ok).toBe(true);
    expect(envios().at(-1)!.xml).toContain("<nDPS>1</nDPS>");
  });

  it("certificado recusado vira mensagem clara", async () => {
    governo = () => new Response("", { status: 403 });
    expect((await emite()).erro).toContain("certificado");
  });
});

describe("modo de teste", () => {
  it("usa o ambiente de testes e não conta como emitida; em produção numera de novo", async () => {
    env.NFSE_AMBIENTE = "teste";
    expect((await emite()).ok).toBe(true);
    expect(envios()[0]!.url).toBe("https://sefin.producaorestrita.nfse.gov.br/SefinNacional/nfse");
    expect(envios()[0]!.xml).toContain("<tpAmb>2</tpAmb>");
    expect(await nota()).toMatchObject({ status: "testada", ambiente: "teste" });
    env.NFSE_AMBIENTE = "producao";
    expect((await emite()).ok).toBe(true);
    expect(envios()[1]!.url).toBe("https://sefin.nfse.gov.br/v2/nfse");
    expect(envios()[1]!.xml).toContain("<tpAmb>1</tpAmb>");
    expect(envios()[1]!.xml).toContain("<nDPS>1</nDPS>");
    expect(await nota()).toMatchObject({ status: "emitida", ambiente: "producao" });
  });
});

describe("quando não emite", () => {
  it("sem certificado ou sem percentual do Simples, avisa o que falta e não chama o governo", async () => {
    delete env.NFSE_MTLS;
    delete env.NFSE_PERCENTUAL_SIMPLES;
    expect(faltaParaEmitir(env)).toEqual(["o certificado na Cloudflare (NFSE_MTLS)", "NFSE_PERCENTUAL_SIMPLES"]);
    expect((await emite()).erro).toContain("NFSE_MTLS");
    expect(chamadas).toHaveLength(0);
  });

  it("sem CPF só emite se o operador pedir sem identificar", async () => {
    const p = { ...(await pagamento()), cliente: { nome: "Ana", documento: null, email: null, endereco: null } };
    expect((await emitir(env, db, p)).erro).toContain("CPF");
    expect(chamadas).toHaveLength(0);
  });

  it("antes da data de início das notas", async () => {
    await gravarConfig(db, "notas_desde", "2026-12-11");
    expect((await emite()).erro).toContain("anterior");
    expect(chamadas).toHaveLength(0);
  });

  it("automático: só ligado, em produção, e só o que foi pago depois de ligar", async () => {
    await rodada(env, db);
    await gravarConfig(db, "emissao_automatica", "1");
    await gravarConfig(db, "emitir_desde", "2026-12-15T00:00:00Z");
    await rodada(env, db);
    expect(chamadas).toHaveLength(0);
    await gravarConfig(db, "emitir_desde", "2026-12-01T00:00:00Z");
    expect((await rodada(env, db)).emitidas).toBe(1);
  });
});

describe("cancelamento e XML", () => {
  it("manda o evento assinado, com o motivo", async () => {
    await emite();
    chamadas = [];
    expect((await cancelar(env, db, await nota(), "curto")).ok).toBe(false);
    expect((await cancelar(env, db, await nota(), "Valor cobrado errado do cliente")).ok).toBe(true);
    const envio = chamadas[0]!;
    expect(envio.url).toBe(`https://sefin.nfse.gov.br/v2/nfse/${CHAVE}/eventos`);
    expect(envio.xml).toContain(`<infPedReg Id="PRE${CHAVE}101101">`);
    expect(envio.xml).toContain("<e101101><xDesc>Cancelamento de NFS-e</xDesc><cMotivo>9</cMotivo><xMotivo>Valor cobrado errado do cliente</xMotivo></e101101>");
    expect(assinaturaConfere(envio.xml!)).toBe(true);
    expect(await nota()).toMatchObject({ status: "cancelada" });
  });

  it("recusado continua emitida; já cancelado no governo passa a cancelada", async () => {
    await emite();
    governo = () => Response.json({ erro: { codigo: "E1", descricao: "Prazo vencido" } }, { status: 400 });
    expect((await cancelar(env, db, await nota(), "Valor cobrado errado do cliente")).erro).toContain("Prazo vencido");
    expect(await nota()).toMatchObject({ status: "emitida" });
    governo = (c) => Response.json({}, { status: c.metodo === "POST" ? 400 : 200 });
    expect((await cancelar(env, db, await nota(), "Valor cobrado errado do cliente")).ok).toBe(true);
  });

  it("o XML só baixa com sessão", async () => {
    await emite();
    const url = "https://ywp.test/api/notas/catallogo%3Ach_1/xml";
    expect((await atender(new Request(url), env)).status).toBe(401);
    const cookie = (await criarSessao(env, "dono@exemplo.com")).split(";")[0]!;
    const res = await atender(new Request(url, { headers: { cookie } }), env);
    expect(await res.text()).toBe(NOTA);
    expect(res.headers.get("content-type")).toContain("xml");
  });
});

describe("fila para confirmar", () => {
  const painel = async (rota: string) => {
    const cookie = (await criarSessao(env, "dono@exemplo.com")).split(";")[0]!;
    return (await atender(new Request(`https://ywp.test/api/${rota}`, { headers: { cookie } }), env)).json() as Promise<{ notasPendentes: number; itens: { pronta: boolean }[] }>;
  };
  const estado = async () => [(await painel("painel")).notasPendentes, (await painel("notas")).itens[0]!.pronta];

  it("entra enquanto falta emitir e sai depois de emitida", async () => {
    expect(await estado()).toEqual([1, true]);
    await emite();
    expect(await estado()).toEqual([0, false]);
  });

  it("recusada volta para a fila; sem resposta, só depois de 10 minutos", async () => {
    governo = () => Response.json({ erros: [{ codigo: "E1", descricao: "x" }] }, { status: 400 });
    await emite();
    expect(await estado()).toEqual([1, true]);
    governo = () => Response.json({}, { status: 500 });
    await emite();
    expect(await estado()).toEqual([0, false]);
    await envelhecer();
    expect(await estado()).toEqual([1, true]);
  });

  it("não entra sem CPF, antes da data de início nem com o emissor sem configurar", async () => {
    await gravarConfig(db, "notas_desde", "2026-12-11");
    expect(await estado()).toEqual([0, false]);
    await gravarConfig(db, "notas_desde", "");
    await db.prepare("UPDATE pagamentos SET cliente = '{}'").run();
    expect(await estado()).toEqual([0, false]);
    delete env.NFSE_MTLS;
    expect((await painel("painel")).notasPendentes).toBe(0);
  });

  it("a testada em teste não volta para a fila, mas vale na produção", async () => {
    env.NFSE_AMBIENTE = "teste";
    await emite();
    expect((await estado())[1]).toBe(false);
    env.NFSE_AMBIENTE = "producao";
    expect((await estado())[1]).toBe(true);
  });

  it("emissão sem confirmação manda no máximo 4 por vez", async () => {
    for (let i = 2; i <= 9; i++) {
      await db.prepare("INSERT INTO pagamentos (id, sistema, data, valor, metodo, cliente) SELECT ?, sistema, data, valor, metodo, cliente FROM pagamentos WHERE id = 'catallogo:ch_1'").bind(`catallogo:ch_${i}`).run();
    }
    await gravarConfig(db, "emissao_automatica", "1");
    await gravarConfig(db, "emitir_desde", "2026-12-01T00:00:00Z");
    expect((await rodada(env, db)).emitidas).toBe(4);
  });
});
