"use client";
// Planta baixa do escritório vista em perspectiva, com paredes, portas e móveis. Cada sala é um setor.
import { useState } from "react";
import { setores } from "@/lib/historia";
import { textoDe, totalDePessoas } from "@/lib/site";
import { useSite } from "@/lib/useSite";

const LARGURA = 720, FUNDO = 420, ALTA = 66, MEIA = 30, MURETA = 12;

/** Área de cada setor na planta: x, y, largura, profundidade. */
const SALAS: Record<string, [number, number, number, number]> = {
  "Engenharia": [0, 0, 250, 180],
  "Infraestrutura e dados": [250, 0, 140, 180],
  "Produto e design": [390, 0, 160, 180],
  "Diretoria e estratégia": [550, 0, 170, 180],
  "Vendas": [0, 240, 190, 180],
  "Marketing e comunicação": [190, 240, 140, 180],
  "Suporte técnico": [330, 240, 170, 180],
  "Suporte financeiro": [500, 240, 110, 180],
  "Financeiro e gestão": [610, 240, 110, 180],
};
const CURTOS: Record<string, string> = { "Diretoria e estratégia": "Diretoria", "Produto e design": "Produto", "Infraestrutura e dados": "Infra", "Marketing e comunicação": "Marketing", "Financeiro e gestão": "Financeiro", "Suporte financeiro": "Sup. financeiro" };

/** Ponto do espaço (x, y, altura) na tela. */
const p = (x: number, y: number, z = 0) => `${((x - y) * 0.866).toFixed(1)},${((x + y) * 0.5 - z).toFixed(1)}`;
const poli = (...pontos: string[]) => pontos.join(" ");

type Peca = { ordem: number; sala?: number; desenho: React.ReactNode };

/** Um bloco no chão: topo e as duas faces que aparecem. */
function bloco(x: number, y: number, w: number, d: number, z: number, h: number, cores: [string, string, string], chave: string, opacidade = 1) {
  return (
    <g key={chave} opacity={opacidade}>
      <polygon points={poli(p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x, y + d, z + h))} fill={cores[1]} />
      <polygon points={poli(p(x + w, y, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x + w, y, z + h))} fill={cores[2]} />
      <polygon points={poli(p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h))} fill={cores[0]} />
    </g>
  );
}

const PAREDE: [string, string, string] = ["#ffffff", "#ece8de", "#d8d3c6"];
const VIDRO: [string, string, string] = ["#e8fbff", "#9fd8e8", "#7fc3d8"];
const MADEIRA: [string, string, string] = ["#3a3d4a", "#2a2c37", "#20222b"];
const METAL: [string, string, string] = ["#cfd3dd", "#aeb3c0", "#9298a6"];

/** Parede em pedaços curtos, para os móveis ficarem na frente ou atrás certo. */
function parede(pecas: Peca[], x1: number, y1: number, x2: number, y2: number, altura: number, opc: { vidro?: boolean; janelas?: boolean } = {}) {
  const horizontal = y1 === y2;
  const total = horizontal ? x2 - x1 : y2 - y1;
  const n = Math.ceil(total / 22), passo = total / n;
  for (let i = 0; i < n; i++) {
    const x = horizontal ? x1 + i * passo : x1 - 3;
    const y = horizontal ? y1 - 3 : y1 + i * passo;
    const w = horizontal ? passo : 6, d = horizontal ? 6 : passo;
    const chave = `p${x1}-${y1}-${x2}-${y2}-${i}`;
    const janela = opc.janelas && i % 3 !== 0;
    pecas.push({
      ordem: x + w / 2 + y + d / 2,
      desenho: (
        <g key={chave}>
          {bloco(x, y, w, d, 0, altura, opc.vidro ? VIDRO : PAREDE, `${chave}b`, opc.vidro ? 0.45 : 1)}
          {janela && (
            <polygon
              points={horizontal
                ? poli(p(x, y + d, 20), p(x + w - (i % 3 === 2 ? 3 : 0), y + d, 20), p(x + w - (i % 3 === 2 ? 3 : 0), y + d, altura - 10), p(x, y + d, altura - 10))
                : poli(p(x + w, y, 20), p(x + w, y + d - (i % 3 === 2 ? 3 : 0), 20), p(x + w, y + d - (i % 3 === 2 ? 3 : 0), altura - 10), p(x + w, y, altura - 10))}
              fill={horizontal ? "#8fd0ec" : "#6fbcdd"}
            />
          )}
        </g>
      ),
    });
  }
}

/** Mesa com monitor, cadeira e a pessoa sentada atrás. */
function posto(x: number, y: number, cor: string, chave: string) {
  const [cx, cy] = p(x + 18, y - 8, 22).split(",").map(Number) as [number, number];
  return [
    {
      ordem: x + 18 + y - 10,
      desenho: (
        <g key={`${chave}c`}>
          {bloco(x + 9, y - 17, 18, 5, 8, 24, MADEIRA, `${chave}e`)}
          {bloco(x + 10, y - 14, 16, 12, 9, 3, MADEIRA, `${chave}a`)}
          <path d={`M${cx - 8},${cy + 9} q0,-14 8,-14 q8,0 8,14 z`} fill={cor} />
          <circle cx={cx} cy={cy - 10} r="5.5" fill="#e9c3a6" />
          <path d={`M${cx - 5.5},${cy - 11} a5.5,5.5 0 0 1 11,0 q-5,-2.5 -11,0z`} fill="#2b2320" />
        </g>
      ),
    },
    {
      ordem: x + 18 + y + 10,
      desenho: (
        <g key={`${chave}m`}>
          {bloco(x + 1, y + 16, 3, 3, 0, 15, METAL, `${chave}1`)}
          {bloco(x + 32, y + 1, 3, 3, 0, 15, METAL, `${chave}2`)}
          {bloco(x + 32, y + 16, 3, 3, 0, 15, METAL, `${chave}3`)}
          {bloco(x, y, 36, 20, 15, 3, ["#f7f5ef", "#d9d5ca", "#c5c0b3"], `${chave}t`)}
          {bloco(x + 20, y + 8, 14, 3, 21, 11, ["#22242d", "#5fc9ff", "#171920"], `${chave}s`)}
          {bloco(x + 26, y + 8, 2, 3, 18, 3, MADEIRA, `${chave}p`)}
          {bloco(x + 6, y + 9, 10, 6, 18, 1, METAL, `${chave}k`)}
        </g>
      ),
    },
  ];
}

function planta(x: number, y: number, chave: string): Peca {
  const [cx, cy] = p(x + 5, y + 5, 16).split(",").map(Number) as [number, number];
  return {
    ordem: x + y + 10,
    desenho: (
      <g key={chave}>
        {bloco(x, y, 10, 10, 0, 12, ["#f2efe8", "#d6d2c8", "#c0bbae"], `${chave}v`)}
        <path d={`M${cx},${cy} q-13,-4 -9,-17 q9,5 9,17 q0,-22 4,-24 q8,12 -4,24 q4,-15 14,-13 q-1,13 -14,13z`} fill="#4fae73" />
      </g>
    ),
  };
}

function estante(x: number, y: number, chave: string): Peca {
  return {
    ordem: x + 27 + y + 6,
    desenho: (
      <g key={chave}>
        {bloco(x, y, 54, 12, 0, 44, MADEIRA, `${chave}c`)}
        {[0, 1, 2, 3, 4, 5].map((i) => bloco(x + 4 + i * 8, y + 2, 6, 11, i % 2 ? 26 : 8, 13, ([["#ffb454", "#e89a35", "#c67f22"], ["#6fe3b2", "#4cc595", "#37a57a"], ["#ff7a8a", "#e45e70", "#c14657"]] as [string, string, string][])[i % 3]!, `${chave}${i}`))}
      </g>
    ),
  };
}

export default function Planta() {
  const site = useSite();
  const [ativo, setAtivo] = useState(2);
  const s = setores[ativo]!;
  const n = site.pessoas[s.nome] ?? s.pessoas;

  const pecas: Peca[] = [];
  // paredes de fora: altas no fundo, mureta na frente
  parede(pecas, 0, 0, LARGURA, 0, ALTA, { janelas: true });
  parede(pecas, 0, 0, 0, FUNDO, ALTA, { janelas: true });
  parede(pecas, 0, FUNDO, LARGURA, FUNDO, MURETA);
  parede(pecas, LARGURA, 0, LARGURA, 180, MURETA);
  parede(pecas, LARGURA, 240, LARGURA, FUNDO, MURETA);
  // divisórias
  [250, 390].forEach((x) => parede(pecas, x, 0, x, 180, MEIA));
  parede(pecas, 550, 0, 550, 180, ALTA - 16, { vidro: true });
  [190, 330, 500, 610].forEach((x) => parede(pecas, x, 240, x, FUNDO, MEIA));
  // paredes do corredor, com a porta de cada sala
  Object.values(SALAS).forEach(([x, y, w]) => {
    const linha = y === 0 ? 180 : 240;
    const vao = x + w / 2 - 20;
    parede(pecas, x, linha, vao, linha, MEIA, { vidro: y === 0 });
    parede(pecas, vao + 40, linha, x + w, linha, MEIA, { vidro: y === 0 });
  });

  setores.forEach((setor, i) => {
    const [x, y, w, d] = SALAS[setor.nome]!;
    const gente = site.pessoas[setor.nome] ?? setor.pessoas;
    const cor = setor.cor;
    const juntar = (...novas: Peca[]) => pecas.push(...novas.map((q) => ({ ...q, sala: i })));
    if (setor.nome === "Diretoria e estratégia") {
      const [cx, cy] = p(x + 70, y + 115, 16).split(",").map(Number) as [number, number];
      juntar(...posto(x + 100, y + 40, cor, `d${i}`));
      juntar({
        ordem: x + 70 + y + 115,
        desenho: (
          <g key="reuniao">
            {bloco(x + 64, y + 109, 12, 12, 0, 14, METAL, "pe")}
            <ellipse cx={cx} cy={cy + 3} rx="50" ry="27" fill="#a9a498" />
            <ellipse cx={cx} cy={cy} rx="50" ry="27" fill="#f7f5ef" />
          </g>
        ),
      });
      [[22, 108], [66, 70], [112, 112], [66, 148]].forEach(([dx, dy], j) => juntar({ ordem: x + dx! + y + dy! + 6, desenho: bloco(x + dx!, y + dy!, 14, 14, 0, 11, MADEIRA, `cad${j}`) }));
      juntar(estante(x + 18, y + 8, `e${i}`), planta(x + w - 22, y + d - 28, `v${i}`));
    } else {
      const colunas = Math.max(1, Math.floor((w - 14) / 52));
      const cabem = colunas * 2;
      const margem = (w - colunas * 52 + 16) / 2;
      for (let j = 0; j < Math.min(gente, cabem); j++) juntar(...posto(x + margem + (j % colunas) * 52, y + 52 + Math.floor(j / colunas) * 66, cor, `${i}-${j}`));
      juntar(planta(x + 10, y + d - 24, `v${i}`));
      if (w >= 130) juntar(estante(x + w - 64, y + 8, `e${i}`));
    }
  });

  // corredor: recepção, sofá e café
  pecas.push(
    { ordem: 665 + 210, desenho: <g key="rec">{bloco(650, 192, 22, 40, 0, 20, ["#f7f5ef", "#5b34c4", "#45278f"], "balcao")}</g> },
    { ordem: 40 + 210, desenho: <g key="sofa">{bloco(20, 190, 60, 10, 0, 22, ["#5b6f8f", "#465873", "#3a4a61"], "encosto")}{bloco(20, 200, 60, 18, 0, 11, ["#6d83a8", "#55698a", "#465873"], "assento")}</g> },
    { ordem: 360 + 196, desenho: <g key="cafe">{bloco(345, 188, 34, 16, 0, 20, METAL, "movel")}{bloco(354, 191, 12, 10, 20, 14, MADEIRA, "maquina")}</g> },
    planta(96, 196, "vc1"),
    planta(700, 222, "vc2"),
  );
  pecas.sort((a, b) => a.ordem - b.ordem);

  return (
    <div className="predio-wrap">
      <div>
        <div className="planta-rolagem">
          <svg className="planta" viewBox="-384 -96 1030 690" role="img" aria-label="Planta do escritório com uma sala por setor">
            {/* laje */}
            {bloco(-6, -6, LARGURA + 12, FUNDO + 12, -16, 16, ["#c9c4b6", "#8f8a7d", "#777266"], "laje")}
            <polygon points={poli(p(0, 0), p(LARGURA, 0), p(LARGURA, FUNDO), p(0, FUNDO))} fill="#b9c3bd" />
            {setores.map((x, i) => {
              const [sx, sy, w, d] = SALAS[x.nome]!;
              return <polygon key={x.nome} className="piso" onClick={() => setAtivo(i)} points={poli(p(sx, sy), p(sx + w, sy), p(sx + w, sy + d), p(sx, sy + d))} fill={i === ativo ? x.cor : i % 2 ? "#8fa7a0" : "#99afa8"} />;
            })}
            {pecas.map((q, i) => (
              <g key={i} onClick={q.sala === undefined ? undefined : () => setAtivo(q.sala!)} className={q.sala === undefined ? "fixo" : "movel"}>{q.desenho}</g>
            ))}
            {setores.map((x, i) => {
              const [sx, sy, w, d] = SALAS[x.nome]!;
              const [tx, ty] = p(sx + w / 2, sy + d / 2, sy === 0 ? 70 : 52).split(",").map(Number) as [number, number];
              const rotulo = `${CURTOS[x.nome] ?? x.nome} · ${site.pessoas[x.nome] ?? x.pessoas}`;
              const largura = rotulo.length * 7.6 + 20;
              return (
                <g key={x.nome} className={`placa${i === ativo ? " sel" : ""}`} onClick={() => setAtivo(i)}>
                  <rect x={tx - largura / 2} y={ty - 13} width={largura} height="23" rx="11.5" />
                  <text x={tx} y={ty + 3} textAnchor="middle">{rotulo}</text>
                </g>
              );
            })}
          </svg>
        </div>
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
        <p>{s.texto}</p>
        <ul>{textoDe(site, `faz.${s.nome}`).split(",").map((f) => <li key={f}>{f.trim()}</li>)}</ul>
        <p className="ficha-total">{totalDePessoas(site.pessoas)} pessoas em {setores.length} setores. Toque em uma sala para visitar.</p>
      </div>
    </div>
  );
}
