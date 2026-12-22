// NFS-e direto no Sistema Nacional (Sefin Nacional), leiaute 1.02, sem intermediário.
// Endereços: https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/apis-prod-restrita-e-producao
import { assinar } from "./assinatura";
import { dataBrasil, digitos, type Ambiente, type Retorno } from "./tipos";
import type { Env, Pagamento } from "../tipos";

const NS = "http://www.sped.fazenda.gov.br/nfse";
const VERSAO = "1.02";
const APLICATIVO = "ywp-1.0";
const BASE: Record<Ambiente, string> = {
  producao: "https://sefin.nfse.gov.br/v2",
  teste: "https://sefin.producaorestrita.nfse.gov.br/SefinNacional",
};
const CONSULTA: Record<Ambiente, string> = {
  producao: "https://www.nfse.gov.br/ConsultaPublica/?tpc=1&chave=",
  teste: "https://www.producaorestrita.nfse.gov.br/ConsultaPublica/?tpc=1&chave=",
};

export type PedidoNota = {
  pagamento: Pagamento;
  valorCentavos: number;
  descricao: string;
  semIdentificar: boolean;
  /** Numeração da DPS: a mesma em toda tentativa do mesmo pagamento. */
  numero: number;
};

const codigoAmbiente = (a: Ambiente) => (a === "producao" ? "1" : "2");
/** O governo só aceita Latin-1, sem quebras de linha nem espaços nas pontas. */
const limpar = (s: string, max: number) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/[^\u0020-\u00ff]/g, "").replace(/\s+/g, " ").trim().slice(0, max).trim();
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tag = (nome: string, conteudo: string) => (conteudo ? `<${nome}>${conteudo}</${nome}>` : "");
const valor = (nome: string, v: string | undefined | null) => tag(nome, v ? esc(v) : "");
const horaBrasil = (agora: number) => `${new Date(agora - 3 * 3600_000 - 60_000).toISOString().slice(0, 19)}-03:00`;

export const serie = (env: Env) => String(Number(env.NFSE_SERIE) || 1);
export const idDps = (env: Env, numero: number) =>
  `DPS${digitos(env.NFSE_MUNICIPIO)}2${digitos(env.NFSE_CNPJ)}${serie(env).padStart(5, "0")}${String(numero).padStart(15, "0")}`;

/** XML completo e assinado de um elemento com Id (infDPS ou infPedReg). */
async function documento(env: Env, raiz: string, filho: string, id: string, corpo: string) {
  const assinatura = await assinar(env, id, `<${filho} xmlns="${NS}" Id="${id}">${corpo}</${filho}>`);
  return `<?xml version="1.0" encoding="UTF-8"?><${raiz} xmlns="${NS}" versao="${VERSAO}"><${filho} Id="${id}">${corpo}</${filho}>${assinatura}</${raiz}>`;
}

export function montarDps(env: Env, p: PedidoNota, ambiente: Ambiente, agora = Date.now()) {
  const municipio = digitos(env.NFSE_MUNICIPIO);
  const simples = env.NFSE_OPCAO_SIMPLES || "3";
  const c = p.pagamento.cliente;
  const documentoCliente = digitos(c.documento);
  const email = c.email && c.email.length <= 80 ? c.email : "";

  const tomador =
    !p.semIdentificar && documentoCliente
      ? tag(
          "toma",
          valor(documentoCliente.length === 14 ? "CNPJ" : "CPF", documentoCliente) +
            valor("xNome", limpar(c.nome ?? "", 150) || "Consumidor") +
            valor("email", limpar(email, 80))
        )
      : "";

  const ibscbs =
    env.NFSE_IBSCBS_CST && env.NFSE_IBSCBS_CLASSE
      ? tag(
          "IBSCBS",
          valor("cIndOp", env.NFSE_INDICADOR_OPERACAO) +
            tag("valores", tag("trib", valor("CST", env.NFSE_IBSCBS_CST) + valor("cClassTrib", env.NFSE_IBSCBS_CLASSE)))
        )
      : "";

  const corpo =
    valor("tpAmb", codigoAmbiente(ambiente)) +
    valor("dhEmi", horaBrasil(agora)) +
    valor("verAplic", APLICATIVO) +
    valor("serie", serie(env)) +
    valor("nDPS", String(p.numero)) +
    valor("dCompet", dataBrasil(p.pagamento.data)) +
    valor("tpEmit", "1") +
    valor("finNFSe", "0") +
    valor("cLocEmi", municipio) +
    tag(
      "prest",
      valor("CNPJ", digitos(env.NFSE_CNPJ)) +
        valor("IM", env.NFSE_IM) +
        tag("regTrib", valor("opSimpNac", simples) + (simples === "3" ? valor("regApTribSN", "1") : "") + valor("regEspTrib", "0"))
    ) +
    tomador +
    valor("indDest", "0") +
    tag(
      "serv",
      tag("locPrest", valor("cLocPrestacao", municipio)) +
        tag("cServ", valor("cTribNac", env.NFSE_CODIGO_SERVICO || "010501") + valor("cNBS", env.NFSE_NBS) + valor("xDescServ", limpar(p.descricao, 2000)))
    ) +
    tag(
      "valores",
      tag("vServPrest", valor("vServ", (p.valorCentavos / 100).toFixed(2))) +
        tag(
          "trib",
          tag(
            "tribMun",
            valor("tribISSQN", "1") + valor("tpRetISSQN", "1") + (env.NFSE_ALIQUOTA_ISS ? valor("pAliq", Number(env.NFSE_ALIQUOTA_ISS).toFixed(2)) : "")
          ) +
            tag("totTrib", simples === "3" ? valor("pTotTribSN", Number(env.NFSE_PERCENTUAL_SIMPLES).toFixed(2)) : valor("indTotTrib", "0"))
        )
    ) +
    ibscbs;

  return { id: idDps(env, p.numero), corpo };
}

async function fluxo(dados: Uint8Array | string, como: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([dados as BlobPart]).stream().pipeThrough(como)).arrayBuffer());
}
export const compactar = async (xml: string) => btoa(String.fromCharCode(...(await fluxo(xml, new CompressionStream("gzip")))));
export const descompactar = async (b64: string) =>
  new TextDecoder().decode(await fluxo(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), new DecompressionStream("gzip")));

type Resposta = { status: number; ok: boolean; dados: Record<string, unknown> };

/** Toda chamada leva o certificado (mTLS), pelo binding NFSE_MTLS. */
async function chamar(env: Env, ambiente: Ambiente, caminho: string, corpo?: unknown): Promise<Resposta> {
  const res = await env.NFSE_MTLS!.fetch(`${BASE[ambiente]}${caminho}`, {
    method: corpo ? "POST" : "GET",
    headers: { accept: "application/json", ...(corpo ? { "content-type": "application/json" } : {}) },
    ...(corpo ? { body: JSON.stringify(corpo) } : {}),
  });
  return { status: res.status, ok: res.ok, dados: (await res.json().catch(() => ({}))) as Record<string, unknown> };
}

const minusculas = (o: unknown) => Object.fromEntries(Object.entries((o ?? {}) as Record<string, unknown>).map(([k, v]) => [k.toLowerCase(), v]));

export function mensagem({ status, dados }: Resposta): string {
  if (status === 401 || status === 403) return "O governo não aceitou o certificado. Confira se é o e-CNPJ da empresa e se não venceu.";
  const d = minusculas(dados);
  const erros = (Array.isArray(d.erros) ? d.erros : d.erro ? [d.erro] : []).map(minusculas);
  const lista = erros.map((e) => [e.codigo, e.descricao ?? e.mensagem, e.complemento].filter(Boolean).join(" ")).join("; ");
  return `${status}: ${lista || d.detail || d.title || d.mensagem || "sem explicação"}`.slice(0, 500);
}

async function emitida(env: Env, ambiente: Ambiente, chave: string, xml?: unknown): Promise<Retorno> {
  let conteudo = typeof xml === "string" ? xml : null;
  if (!conteudo) conteudo = ((await chamar(env, ambiente, `/nfse/${chave}`).catch(() => null))?.dados.nfseXmlGZipB64 as string) ?? null;
  const numero = conteudo ? (await descompactar(conteudo)).match(/<nNFSe>(\d+)<\/nNFSe>/)?.[1] : null;
  return { status: ambiente === "producao" ? "emitida" : "testada", ref: chave, numero: numero ?? null, url: CONSULTA[ambiente] + chave };
}

/** Chave da nota já gerada para essa DPS, se o governo chegou a receber um envio anterior. */
async function procurar(env: Env, ambiente: Ambiente, id: string): Promise<string | null> {
  let res = await chamar(env, ambiente, `/dps/${id.slice(3)}`);
  if (res.status === 400) res = await chamar(env, ambiente, `/dps/${id}`);
  if (res.status >= 500) throw new Error(mensagem(res));
  return typeof res.dados.chaveAcesso === "string" ? res.dados.chaveAcesso : null;
}

/** Lança quando não dá para saber se a nota saiu; recusa do governo volta como "erro". */
export async function emitirNoGoverno(env: Env, p: PedidoNota, ambiente: Ambiente, jaEnviada: boolean): Promise<Retorno> {
  const { id, corpo } = montarDps(env, p, ambiente);
  if (jaEnviada) {
    const chave = await procurar(env, ambiente, id);
    if (chave) return emitida(env, ambiente, chave);
  }
  const res = await chamar(env, ambiente, "/nfse", { dpsXmlGZipB64: await compactar(await documento(env, "DPS", "infDPS", id, corpo)) });
  if (res.ok && typeof res.dados.chaveAcesso === "string") return emitida(env, ambiente, res.dados.chaveAcesso, res.dados.nfseXmlGZipB64);
  if (res.ok || res.status >= 500 || res.status === 429) throw new Error(`O governo não respondeu direito (${mensagem(res)}).`);
  return { status: "erro", ref: null, erro: mensagem(res) };
}

export async function cancelarNoGoverno(env: Env, ambiente: Ambiente, chave: string, motivo: string): Promise<Retorno> {
  const evento = "101101";
  const corpo =
    valor("tpAmb", codigoAmbiente(ambiente)) +
    valor("verAplic", APLICATIVO) +
    valor("dhEvento", horaBrasil(Date.now())) +
    valor("CNPJAutor", digitos(env.NFSE_CNPJ)) +
    valor("chNFSe", chave) +
    tag(`e${evento}`, valor("xDesc", "Cancelamento de NFS-e") + valor("cMotivo", "9") + valor("xMotivo", limpar(motivo, 255)));
  const xml = await documento(env, "pedRegEvento", "infPedReg", `PRE${chave}${evento}`, corpo);
  const res = await chamar(env, ambiente, `/nfse/${chave}/eventos`, { pedidoRegistroEventoXmlGZipB64: await compactar(xml) });
  // já cancelada numa tentativa anterior que ficou sem resposta
  if (res.ok || (await chamar(env, ambiente, `/nfse/${chave}/eventos/${evento}/1`)).ok) return { status: "cancelada", ref: chave };
  return { status: "erro", ref: chave, erro: mensagem(res) };
}

/** XML da nota, o documento que a contabilidade pede. */
export async function xmlDaNota(env: Env, ambiente: Ambiente, chave: string): Promise<string | null> {
  const res = await chamar(env, ambiente, `/nfse/${chave}`);
  return res.ok && typeof res.dados.nfseXmlGZipB64 === "string" ? descompactar(res.dados.nfseXmlGZipB64) : null;
}
