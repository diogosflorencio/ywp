// Login do operador: a conta Google dele, conferida no servidor, vira um cookie assinado.
import type { Env } from "./tipos";

export const COOKIE = "ywp_sessao";
const VALIDADE = 7 * 86400;
const enc = new TextEncoder();

export const b64url = (dados: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof dados === "string" ? enc.encode(dados) : new Uint8Array(dados);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const deB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const lerJson = (s: string) => JSON.parse(new TextDecoder().decode(deB64url(s)));

export function loginConfigurado(env: Env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.OPERADOR_EMAIL && (env.SESSAO_SEGREDO?.length ?? 0) >= 32);
}

const eOperador = (env: Env, email: unknown) =>
  typeof email === "string" && email.toLowerCase() === env.OPERADOR_EMAIL?.trim().toLowerCase();

const chaveHmac = (segredo: string) =>
  crypto.subtle.importKey("raw", enc.encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function criarSessao(env: Env, email: string, agora = Date.now()): Promise<string> {
  const corpo = b64url(JSON.stringify({ email, exp: Math.floor(agora / 1000) + VALIDADE }));
  const assinatura = await crypto.subtle.sign("HMAC", await chaveHmac(env.SESSAO_SEGREDO!), enc.encode(corpo));
  return `${COOKIE}=${corpo}.${b64url(assinatura)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${VALIDADE}`;
}

export const encerrarSessao = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/** E-mail do operador logado, ou null. */
export async function lerSessao(env: Env, request: Request, agora = Date.now()): Promise<string | null> {
  if (!loginConfigurado(env)) return null;
  const valor = (request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [corpo, assinatura] = valor?.split(".") ?? [];
  if (!corpo || !assinatura) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await chaveHmac(env.SESSAO_SEGREDO!), deB64url(assinatura), enc.encode(corpo));
    if (!ok) return null;
    const dados = lerJson(corpo);
    // se o operador mudar, as sessões antigas caem
    return dados.exp > agora / 1000 && eOperador(env, dados.email) ? dados.email : null;
  } catch {
    return null;
  }
}

type ChaveGoogle = JsonWebKey & { kid: string };

/** Confere o token do "Entrar com Google" e devolve o e-mail só se for o do operador. */
export async function conferirGoogle(env: Env, token: string, buscar: typeof fetch = fetch, agora = Date.now()): Promise<string | null> {
  if (!loginConfigurado(env)) return null;
  const [cabecalho, corpo, assinatura] = token.split(".");
  if (!cabecalho || !corpo || !assinatura) return null;
  try {
    const { kid, alg } = lerJson(cabecalho);
    if (alg !== "RS256") return null;
    const res = await buscar("https://www.googleapis.com/oauth2/v3/certs");
    if (!res.ok) return null;
    const jwk = ((await res.json()) as { keys: ChaveGoogle[] }).keys.find((k) => k.kid === kid);
    if (!jwk) return null;
    const chave = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", chave, deB64url(assinatura), enc.encode(`${cabecalho}.${corpo}`));
    if (!ok) return null;
    const d = lerJson(corpo);
    const emissor = d.iss === "accounts.google.com" || d.iss === "https://accounts.google.com";
    if (!emissor || d.aud !== env.GOOGLE_CLIENT_ID || !(d.exp > agora / 1000)) return null;
    return d.email_verified === true && eOperador(env, d.email) ? d.email : null;
  } catch {
    return null;
  }
}
