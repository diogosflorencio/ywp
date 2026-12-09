"use client";
import { useState } from "react";
import { sistemas } from "@/lib/empresa";
import BrowserFrame from "./BrowserFrame";

const produtos = sistemas.filter((s) => s.prints.length > 0);

// Passeio pelos produtos: escolhe o sistema e a tela, com a explicação ao lado.
export default function Tour() {
  const [p, setP] = useState(0);
  const [t, setT] = useState(0);
  const s = produtos[p];
  const print = s.prints[t] ?? s.prints[0];
  return (
    <div className="tour">
      <div className="tour-abas" role="group" aria-label="Produto">
        {produtos.map((x, i) => (
          <button key={x.slug} type="button" aria-pressed={i === p} onClick={() => { setP(i); setT(0); }}>
            <strong>{x.nome}</strong><span>{x.categoria}</span>
          </button>
        ))}
      </div>
      <div className="tour-corpo">
        <div className="tour-texto">
          <p>{s.descricao}</p>
          <dl>
            {s.recursos.map((r) => (<div key={r.titulo}><dt>{r.titulo}</dt><dd>{r.texto}</dd></div>))}
          </dl>
          <div className="hero-actions">
            {s.site && <a className="btn btn-primary" href={s.site} target="_blank" rel="noopener noreferrer">Abrir o {s.nome}</a>}
            <a className="btn" href={`/sistemas/${s.slug}/`}>Ver detalhes</a>
          </div>
        </div>
        <div className="tour-tela">
          <BrowserFrame key={print.src} src={print.src} alt={`${s.nome}: ${print.legenda}`} url={(s.site ?? "").replace(/^https?:\/\//, "")} w={print.w} h={print.h} />
          <div className="tour-miniaturas" role="group" aria-label="Telas">
            {s.prints.map((x, i) => (
              <button key={x.src} type="button" aria-pressed={i === t} onClick={() => setT(i)} aria-label={x.legenda}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.src} alt="" loading="lazy" />
                <span>{x.legenda}</span>
              </button>
            ))}
          </div>
          <div className="tour-numeros">
            {s.numeros.map((n) => (<div key={n.rotulo}><b>{n.valor}</b><span>{n.rotulo}</span></div>))}
          </div>
        </div>
      </div>
    </div>
  );
}
