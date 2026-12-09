"use client";
import { useState } from "react";
import { setores, totalPessoas } from "@/lib/historia";

// O prédio da empresa: cada andar é um setor e cada janela acesa é uma pessoa.
export default function Predio() {
  const [ativo, setAtivo] = useState(3);
  const s = setores[ativo];
  return (
    <div className="predio-wrap">
      <div className="predio">
        <div className="predio-antena" aria-hidden="true" />
        <div className="predio-topo">YWP</div>
        {setores.map((x, i) => (
          <button key={x.nome} type="button" className="andar" aria-pressed={i === ativo} onClick={() => setAtivo(i)} onMouseEnter={() => setAtivo(i)} style={{ "--cor": x.cor } as React.CSSProperties}>
            <span>{x.nome}</span>
            <span className="janelas" aria-hidden="true">
              {Array.from({ length: 6 }, (_, j) => <i key={j} className={j < x.pessoas ? "acesa" : ""} style={{ animationDelay: `${(i * 3 + j) * 0.23}s` }} />)}
            </span>
            <span className="andar-n">{x.pessoas}</span>
          </button>
        ))}
        <div className="predio-chao" aria-hidden="true"><span /></div>
      </div>

      <div className="ficha" style={{ "--cor": s.cor } as React.CSSProperties} aria-live="polite">
        <p className="ficha-apelido">{s.apelido}</p>
        <h3>{s.nome}</h3>
        <p className="ficha-n"><strong>{s.pessoas}</strong> {s.pessoas === 1 ? "pessoa" : "pessoas"}</p>
        <div className="bonecos" aria-hidden="true">
          {Array.from({ length: s.pessoas }, (_, i) => (
            <svg key={`${s.nome}-${i}`} viewBox="0 0 24 32" style={{ animationDelay: `${i * 0.08}s` }}>
              <circle cx="12" cy="8" r="7" /><path d="M1 31c0-8 5-13 11-13s11 5 11 13z" />
            </svg>
          ))}
        </div>
        <p>{s.texto}</p>
        <ul>{s.faz.map((f) => <li key={f}>{f}</li>)}</ul>
        <p className="ficha-total">{totalPessoas} pessoas no prédio todo. Toque em um andar para visitar.</p>
      </div>
    </div>
  );
}
