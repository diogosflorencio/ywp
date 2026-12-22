import type { Env } from "../tipos";

export type Ambiente = "producao" | "teste";

export type Retorno = {
  status: "emitida" | "testada" | "erro" | "cancelada";
  ref: string | null;
  numero?: string | null;
  url?: string | null;
  erro?: string | null;
};

export const producao = (env: Env) => env.NFSE_AMBIENTE === "producao";
export const ambienteDe = (env: Env): Ambiente => (producao(env) ? "producao" : "teste");
export const digitos = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

/** Data no fuso de Brasília. */
export const dataBrasil = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600_000).toISOString().slice(0, 10);
