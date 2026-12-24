"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/lib/api";
import { sistemas } from "@/lib/empresa";
import { bases, type Anexo, type Base, type CentralFiscal, type SituacaoVista } from "@/lib/fiscal";

export type Salvar = (acao: string, corpo: object) => Promise<boolean>;
export type Aba = { d: CentralFiscal; salvar: Salvar };

export const dataBR = (d: string) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");
export const mesBR = (m: string) => (m.length === 7 ? `${m.slice(5)}/${m.slice(0, 4)}` : m);
export const produto = (slug: string) => sistemas.find((s) => s.slug === slug)?.nome ?? (slug || "Sem produto");
export const paraCentavos = (v: string) => (v.trim() === "" ? null : Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100));
export const emReais = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2).replace(".", ","));

export const SeloBase = ({ base }: { base: Base }) => <span className={`selo selo-${base}`}>{bases[base]}</span>;
export const SeloSituacao = ({ s, nome }: { s: SituacaoVista; nome: string }) => <span className={`selo selo-${s}`}>{nome}</span>;

export function Campo({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{nome}</span>
      {children}
    </label>
  );
}

export function Escolha({ nome, valor, opcoes, mudar }: { nome: string; valor: string; opcoes: Record<string, string>; mudar: (v: string) => void }) {
  return (
    <Campo nome={nome}>
      <select className="input" value={valor} onChange={(e) => mudar(e.target.value)}>
        {Object.entries(opcoes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </Campo>
  );
}

export function Texto({ nome, valor, mudar, tipo = "text", dica }: { nome: string; valor: string; mudar: (v: string) => void; tipo?: string; dica?: string }) {
  return (
    <Campo nome={nome}>
      <input className="input" type={tipo} value={valor} placeholder={dica} onChange={(e) => mudar(e.target.value)} />
    </Campo>
  );
}

/** Formulário que guarda o rascunho e manda para o servidor. */
export function useRascunho<T extends object>(inicial: T) {
  const [v, setV] = useState(inicial);
  return { v, set: (k: keyof T) => (x: string) => setV((a) => ({ ...a, [k]: x })), trocar: setV };
}

export const enviar = (f: () => unknown) => (e: FormEvent) => {
  e.preventDefault();
  void f();
};

const paraBase64 = async (arquivo: File) => {
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};

export function Comprovantes({ alvo, anexos, salvar }: { alvo: string; anexos: Anexo[]; salvar: Salvar }) {
  const [aviso, setAviso] = useState("");
  const meus = anexos.filter((a) => a.alvo === alvo);
  async function anexar(arquivo: File | undefined) {
    if (!arquivo) return;
    if (arquivo.size > 700_000) return setAviso("O arquivo passa de 700 KB.");
    setAviso("Enviando...");
    const ok = await salvar("anexo", { alvo, nome: arquivo.name, tipo: arquivo.type, dados: await paraBase64(arquivo) });
    setAviso(ok ? "Anexado." : "");
  }
  return (
    <div className="comprovantes">
      {meus.map((a) => (
        <span key={a.id} className="comprovante">
          <a href={`/api/fiscal/anexo/${a.id}`}>{a.nome}</a>
          <button type="button" className="btn btn-pequeno" onClick={() => void salvar("arquivar-anexo", { id: a.id })}>Arquivar</button>
        </span>
      ))}
      <label className="btn btn-pequeno">
        Anexar comprovante
        <input type="file" className="so-leitor" accept=".pdf,.png,.jpg,.jpeg,.xml,.txt,.csv" onChange={(e) => void anexar(e.target.files?.[0])} />
      </label>
      {aviso && <span role="status" className="nota-rodape">{aviso}</span>}
    </div>
  );
}

export async function buscarCentral() {
  return api<CentralFiscal>("fiscal");
}
