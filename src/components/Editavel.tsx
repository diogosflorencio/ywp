"use client";
// Um valor com um lápis do lado: clica, edita ali mesmo e Enter salva.
import { useState } from "react";

export default function Editavel({ valor, rotulo, salvar, longo, numero, children }: { valor: string; rotulo: string; salvar: (v: string) => Promise<unknown>; longo?: boolean; numero?: boolean; children?: React.ReactNode }) {
  const [rascunho, setRascunho] = useState<string | null>(null);
  const [erro, setErro] = useState("");

  async function gravar() {
    if (rascunho === null) return;
    try {
      if (rascunho !== valor) await salvar(rascunho);
      setRascunho(null);
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu para salvar.");
    }
  }

  if (rascunho === null)
    return (
      <span className="editavel">
        <span>{children ?? (valor || <em>vazio</em>)}</span>
        <button type="button" className="lapis" aria-label={`Editar ${rotulo}`} title="Editar" onClick={() => setRascunho(valor)}>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1zM14 7l3 3" /></svg>
        </button>
      </span>
    );

  const comum = {
    className: "input",
    autoFocus: true,
    value: rascunho,
    "aria-label": rotulo,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setRascunho(e.target.value),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Escape") setRascunho(null);
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void gravar();
      }
    },
  };
  return (
    <span className="editando">
      {longo ? <textarea rows={3} {...comum} /> : <input type={numero ? "number" : "text"} min={numero ? 0 : undefined} {...comum} />}
      <button type="button" className="btn btn-primary btn-pequeno" onClick={gravar}>Salvar</button>
      <button type="button" className="btn btn-pequeno" onClick={() => setRascunho(null)}>Cancelar</button>
      {erro && <em role="alert">{erro}</em>}
    </span>
  );
}
