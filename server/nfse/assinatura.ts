// Assinatura XMLDSig com o certificado A1. O XML é montado já na forma canônica
// (sem espaços, sem tags auto-fechadas, texto escapado), então não precisa de biblioteca.
import type { Env } from "../tipos";

const DS = "http://www.w3.org/2000/09/xmldsig#";
const C14N = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";

// o manual do governo pede SHA-1; NFSE_ASSINATURA=sha256 troca, se ele passar a recusar
const ALGORITMOS = {
  sha1: { hash: "SHA-1", assinatura: `${DS}rsa-sha1`, resumo: `${DS}sha1` },
  sha256: { hash: "SHA-256", assinatura: "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256", resumo: "http://www.w3.org/2001/04/xmlenc#sha256" },
};

function blocoPem(pem: unknown, tipo: string): string {
  const bloco = String(pem ?? "").match(new RegExp(`-----BEGIN ${tipo}-----([\\s\\S]+?)-----END ${tipo}-----`));
  if (!bloco) throw new Error(`Certificado mal configurado: falta o bloco ${tipo}.`);
  return bloco[1]!.replace(/\s/g, "");
}

const b64 = (dados: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(dados)));
const texto = (s: string) => new TextEncoder().encode(s);

/** Devolve o bloco <Signature> do elemento `canonico`, que tem o atributo Id. */
export async function assinar(env: Env, id: string, canonico: string): Promise<string> {
  const alg = ALGORITMOS[env.NFSE_ASSINATURA === "sha256" ? "sha256" : "sha1"];
  const der = Uint8Array.from(atob(blocoPem(env.NFSE_CHAVE_PRIVADA, "PRIVATE KEY")), (c) => c.charCodeAt(0));
  const chave = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: alg.hash }, false, ["sign"]);

  const conteudo =
    `<CanonicalizationMethod Algorithm="${C14N}"></CanonicalizationMethod>` +
    `<SignatureMethod Algorithm="${alg.assinatura}"></SignatureMethod>` +
    `<Reference URI="#${id}"><Transforms>` +
    `<Transform Algorithm="${DS}enveloped-signature"></Transform><Transform Algorithm="${C14N}"></Transform>` +
    `</Transforms><DigestMethod Algorithm="${alg.resumo}"></DigestMethod>` +
    `<DigestValue>${b64(await crypto.subtle.digest(alg.hash, texto(canonico)))}</DigestValue></Reference>`;

  const valor = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", chave, texto(`<SignedInfo xmlns="${DS}">${conteudo}</SignedInfo>`));
  return (
    `<Signature xmlns="${DS}"><SignedInfo>${conteudo}</SignedInfo><SignatureValue>${b64(valor)}</SignatureValue>` +
    `<KeyInfo><X509Data><X509Certificate>${blocoPem(env.NFSE_CERTIFICADO, "CERTIFICATE")}</X509Certificate></X509Data></KeyInfo></Signature>`
  );
}
