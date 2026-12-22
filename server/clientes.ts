// Notas que cada sistema mostra ao próprio cliente. Um sistema nunca vê as notas de outro.
import { sistemas } from "../src/lib/empresa";
import { lerNotas, lerPagamentos } from "./dados";
import { xml } from "./notas";
import type { Banco, Env, Pagamento } from "./tipos";

/** O sistema dono da chave CHAVE_<SISTEMA>, ou null. */
export function sistemaDaChave(env: Env, autorizacao: string | null): string | null {
  const chave = autorizacao?.startsWith("Bearer ") ? autorizacao.slice(7) : "";
  if (chave.length < 32) return null;
  return sistemas.find((s) => env[`CHAVE_${s.slug.toUpperCase()}`] === chave)?.slug ?? null;
}

const doCliente = (p: Pagamento, sistema: string, email: string) => p.sistema === sistema && !p.teste && p.cliente.email?.trim().toLowerCase() === email;

/** Só notas de verdade: as de teste e as dispensadas não aparecem. */
async function reais(db: Banco, sistema: string, email: string) {
  const notas = new Map((await lerNotas(db)).map((n) => [n.pagamento_id, n]));
  return (await lerPagamentos(db)).flatMap((p) => {
    const nota = notas.get(p.id);
    return doCliente(p, sistema, email) && nota && nota.ambiente === "producao" && ["emitida", "cancelada"].includes(nota.status) ? [{ p, nota }] : [];
  });
}

export async function notasDoCliente(db: Banco, sistema: string, email: string) {
  return (await reais(db, sistema, email)).map(({ p, nota }) => ({
    pagamento: p.id.slice(sistema.length + 1),
    data: p.data,
    valor: p.valor - p.estornado,
    numero: nota.numero,
    situacao: nota.status,
    url: nota.url,
  }));
}

export async function xmlDoCliente(env: Env, db: Banco, sistema: string, email: string, pagamento: string) {
  const achada = (await reais(db, sistema, email)).find(({ p }) => p.id === `${sistema}:${pagamento}`);
  return achada ? xml(env, achada.nota) : null;
}
