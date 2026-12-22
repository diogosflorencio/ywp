"use client";
// Os setores como uma planta vista de cima, em perspectiva. Cada sala pode ser selecionada.
import { useState } from "react";
import { setores } from "@/lib/historia";
import { totalDePessoas } from "@/lib/site";
import { useSite } from "@/lib/useSite";

const LADO = 120, VAO = 10, PAREDE = 30;
const CURTOS: Record<string, string> = { "Diretoria e estratégia": "Diretoria", "Produto e design": "Produto", "Infraestrutura e dados": "Infraestrutura", "Marketing e comunicação": "Marketing", "Financeiro e gestão": "Financeiro" };

/** Ponto do piso (x, y, altura) na tela. */
const p = (x: number, y: number, z = 0) => `${((x - y) * 0.866).toFixed(1)},${((x + y) * 0.5 - z).toFixed(1)}`;
const face = (...pontos: string[]) => pontos.join(" ");

function Mesa({ x, y, cor }: { x: number; y: number; cor: string }) {
  const w = 24, d = 16, h = 11;
  const [cx, cy] = p(x + w / 2, y - 7, 15).split(",").map(Number) as [number, number];
  return (
    <g>
      <ellipse cx={cx} cy={cy + 8} rx="6" ry="8" fill={cor} />
      <circle cx={cx} cy={cy - 3} r="4.6" fill="#f1e6da" />
      <polygon points={face(p(x, y + d, 0), p(x + w, y + d, 0), p(x + w, y + d, h), p(x, y + d, h))} fill="#8a90a8" />
      <polygon points={face(p(x + w, y, 0), p(x + w, y + d, 0), p(x + w, y + d, h), p(x + w, y, h))} fill="#6d728a" />
      <polygon points={face(p(x, y, h), p(x + w, y, h), p(x + w, y + d, h), p(x, y + d, h))} fill="#dfe2ee" />
    </g>
  );
}

export default function Planta() {
  const site = useSite();
  const [ativo, setAtivo] = useState(2);
  const s = setores[ativo]!;
  const n = site.pessoas[s.nome] ?? s.pessoas;
  // desenha do fundo para a frente
  const salas = setores.map((x, i) => ({ x, i, col: i % 3, lin: Math.floor(i / 3) })).sort((a, b) => a.col + a.lin - (b.col + b.lin));
  const origem = (col: number, lin: number) => [col * (LADO + VAO), lin * (LADO + VAO)] as const;

  return (
    <div className="predio-wrap">
      <div>
        <svg className="planta" viewBox="-350 -70 700 490" aria-hidden="true">
          {salas.map(({ x, i, col, lin }) => {
            const [ox, oy] = origem(col, lin);
            const sel = i === ativo;
            const gente = Math.min(6, site.pessoas[x.nome] ?? x.pessoas);
            return (
              <g key={x.nome} className={`sala${sel ? " sel" : ""}`} onClick={() => setAtivo(i)}>
                <polygon points={face(p(ox, oy + LADO, 0), p(ox + LADO, oy + LADO, 0), p(ox + LADO, oy + LADO, -10), p(ox, oy + LADO, -10))} fill="#14141d" />
                <polygon points={face(p(ox + LADO, oy, 0), p(ox + LADO, oy + LADO, 0), p(ox + LADO, oy + LADO, -10), p(ox + LADO, oy, -10))} fill="#0d0d14" />
                <polygon className="piso" points={face(p(ox, oy), p(ox + LADO, oy), p(ox + LADO, oy + LADO), p(ox, oy + LADO))} fill={sel ? x.cor : "#2a2b3d"} />
                <polygon points={face(p(ox, oy), p(ox + LADO, oy), p(ox + LADO, oy, PAREDE), p(ox, oy, PAREDE))} fill={x.cor} opacity=".85" />
                <polygon points={face(p(ox, oy), p(ox, oy + LADO), p(ox, oy + LADO, PAREDE), p(ox, oy, PAREDE))} fill={x.cor} opacity=".6" />
                {Array.from({ length: gente }, (_, j) => <Mesa key={j} x={ox + 14 + (j % 3) * 34} y={oy + 34 + Math.floor(j / 3) * 46} cor={sel ? "#16151c" : x.cor} />)}
              </g>
            );
          })}
          {salas.map(({ x, i, col, lin }) => {
            const [ox, oy] = origem(col, lin);
            const [tx, ty] = p(ox + LADO / 2, oy + LADO / 2, 56).split(",").map(Number) as [number, number];
            const rotulo = `${CURTOS[x.nome] ?? x.nome} · ${site.pessoas[x.nome] ?? x.pessoas}`;
            const largura = rotulo.length * 7.4 + 18;
            return (
              <g key={x.nome} className={`placa${i === ativo ? " sel" : ""}`} onClick={() => setAtivo(i)}>
                <rect x={tx - largura / 2} y={ty - 13} width={largura} height="22" rx="11" />
                <text x={tx} y={ty + 2} textAnchor="middle">{rotulo}</text>
              </g>
            );
          })}
        </svg>
        <div className="planta-salas" role="group" aria-label="Setores">
          {setores.map((x, i) => (
            <button key={x.nome} type="button" aria-pressed={i === ativo} onClick={() => setAtivo(i)} style={{ "--cor": x.cor } as React.CSSProperties}>{x.nome}</button>
          ))}
        </div>
      </div>

      <div className="ficha" style={{ "--cor": s.cor } as React.CSSProperties} aria-live="polite">
        <p className="ficha-apelido">{s.apelido}</p>
        <h3>{s.nome}</h3>
        <p className="ficha-n"><strong>{n}</strong> {n === 1 ? "pessoa" : "pessoas"}</p>
        <div className="bonecos" aria-hidden="true">
          {Array.from({ length: Math.min(8, n) }, (_, i) => (
            <svg key={`${s.nome}-${i}`} viewBox="0 0 24 32" style={{ animationDelay: `${i * 0.08}s` }}>
              <circle cx="12" cy="8" r="7" /><path d="M1 31c0-8 5-13 11-13s11 5 11 13z" />
            </svg>
          ))}
        </div>
        <p>{s.texto}</p>
        <ul>{s.faz.map((f) => <li key={f}>{f}</li>)}</ul>
        <p className="ficha-total">{totalDePessoas(site.pessoas)} pessoas em {setores.length} setores. Toque em uma sala para visitar.</p>
      </div>
    </div>
  );
}
