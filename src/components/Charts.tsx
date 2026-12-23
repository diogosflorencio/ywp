"use client";
// Gráficos em SVG, sem dependências. Cores vêm do tema.
import { useState } from "react";
const reais = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;
const formatar = (v: number, unidade: string) => (unidade === "R$" ? reais(v) : Math.round(v).toLocaleString("pt-BR"));
const curto = (v: number) => (v >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(Math.round(v)));

// Teto "redondo" para o eixo (1.000, 2.000, 5.000...).
function teto(v: number) {
  const base = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1))));
  return [1, 2, 4, 5, 8, 10].map((m) => m * base).find((x) => x >= v) ?? v;
}

function Eixo({ max, w, y, l }: { max: number; w: number; y: (v: number) => number; l: number }) {
  return (
    <>
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <g key={g}>
          <line x1={l} x2={w - 8} y1={y(max * g)} y2={y(max * g)} stroke="var(--border)" strokeDasharray={g ? "3 4" : undefined} />
          <text x={l - 8} y={y(max * g) + 4} textAnchor="end">{curto(max * g)}</text>
        </g>
      ))}
    </>
  );
}

type Serie = { nome: string; cor: string; data: number[] };

/** Legenda que também liga e desliga cada série. */
function Legenda({ itens, ocultas, alternar }: { itens: Serie[]; ocultas: string[]; alternar: (nome: string) => void }) {
  return (
    <div className="legend">
      {itens.map((s) => (
        <button key={s.nome} type="button" aria-pressed={!ocultas.includes(s.nome)} onClick={() => alternar(s.nome)}>
          <i style={{ background: s.cor }} />{s.nome}
        </button>
      ))}
    </div>
  );
}

// Quadro que acompanha o mouse (ou o dedo, ou as setas) com os valores do mês.
function Dica({ titulo, anterior, series, i, unidade, somar, esquerda }: { titulo: string; anterior?: string; series: Serie[]; i: number; unidade: string; somar?: boolean; esquerda: number }) {
  const total = (j: number) => series.reduce((a, s) => a + s.data[j]!, 0);
  const variacao = (v: number, a: number) => (i && a ? `${v >= a ? "+" : ""}${Math.round(((v - a) / Math.abs(a)) * 100)}%` : "");
  return (
    <div className={`dica${esquerda > 0.55 ? " vira" : ""}`} style={{ left: `${esquerda * 100}%` }} role="status">
      <strong>{titulo}</strong>
      <table>
        <tbody>
          {series.map((s) => (
            <tr key={s.nome}>
              <td><i style={{ background: s.cor }} />{s.nome}</td>
              <td>{formatar(s.data[i]!, unidade)}</td>
              <td>{variacao(s.data[i]!, s.data[i - 1] ?? 0)}</td>
            </tr>
          ))}
          {somar && series.length > 1 && <tr className="soma"><td>Total</td><td>{formatar(total(i), unidade)}</td><td>{variacao(total(i), i ? total(i - 1) : 0)}</td></tr>}
        </tbody>
      </table>
      {anterior && <small>Variação sobre {anterior}</small>}
    </div>
  );
}

/** Mês sob o ponteiro e séries desligadas na legenda. */
function useLeitura(n: number, posicao: (x: number) => number) {
  const [i, setI] = useState<number | null>(null);
  const [ocultas, setOcultas] = useState<string[]>([]);
  const limitar = (v: number) => Math.min(n - 1, Math.max(0, v));
  return {
    i,
    ocultas,
    alternar: (nome: string) => setOcultas((o) => (o.includes(nome) ? o.filter((x) => x !== nome) : [...o, nome])),
    eventos: {
      tabIndex: 0,
      onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        setI(limitar(posicao((e.clientX - r.left) / r.width)));
      },
      onPointerDown: (e: React.PointerEvent<SVGSVGElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        setI(limitar(posicao((e.clientX - r.left) / r.width)));
      },
      onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && setI(null),
      onBlur: () => setI(null),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        setI((v) => limitar(v === null ? n - 1 : v + (e.key === "ArrowLeft" ? -1 : 1)));
      },
    },
  };
}

// Barras empilhadas: cada cor é um produto, com o total em cima.
export function StackedBars({ series, labels, height = 280 }: { series: Serie[]; labels: string[]; height?: number }) {
  const w = 640, pad = { l: 52, r: 8, t: 24, b: 28 };
  const bw = (w - pad.l - pad.r) / labels.length;
  const { i: ativo, ocultas, alternar, eventos } = useLeitura(labels.length, (x) => Math.floor((x * w - pad.l) / bw));
  const visiveis = series.filter((s) => !ocultas.includes(s.nome));
  const totais = labels.map((_, i) => visiveis.reduce((a, s) => a + s.data[i]!, 0));
  const max = teto(Math.max(...totais, 0) * 1.05);
  const y = (v: number) => pad.t + (height - pad.t - pad.b) * (1 - v / max);
  return (
    <>
      <div className="grafico">
        <svg className="chart" viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label="Receita por produto em cada mês. Use as setas para ler cada mês." {...eventos}>
          <Eixo max={max} w={w} y={y} l={pad.l} />
          {labels.map((l, i) => {
            let base = 0;
            return (
              <g key={l} opacity={ativo === null || ativo === i ? 1 : 0.35}>
                {ativo === i && <rect x={pad.l + i * bw} y={pad.t - 12} width={bw} height={height - pad.t - pad.b + 12} fill="var(--text)" opacity="0.07" rx="4" />}
                {visiveis.map((s) => {
                  const v = s.data[i]!;
                  if (!v) return null;
                  const topo = y(base + v), h = y(base) - topo;
                  base += v;
                  return <rect key={s.nome} x={pad.l + i * bw + bw * 0.22} y={topo} width={bw * 0.56} height={Math.max(0, h - 1.5)} rx="2" fill={s.cor} />;
                })}
                <text className="valor" x={pad.l + i * bw + bw / 2} y={y(totais[i]!) - 8} textAnchor="middle">{curto(totais[i]!)}</text>
                <text x={pad.l + i * bw + bw / 2} y={height - 8} textAnchor="middle">{l}</text>
              </g>
            );
          })}
        </svg>
        {ativo !== null && <Dica titulo={labels[ativo]!} anterior={labels[ativo - 1]} series={visiveis} i={ativo} unidade="R$" somar esquerda={(pad.l + ativo * bw + bw / 2) / w} />}
      </div>
      <Legenda itens={series} ocultas={ocultas} alternar={alternar} />
    </>
  );
}

// Linhas no mesmo eixo, com área preenchida na primeira e o último valor marcado.
export function LineChart({ series, labels, height = 280, unidade = "R$" }: { series: Serie[]; labels: string[]; height?: number; unidade?: string }) {
  const w = 640, pad = { l: 52, r: 24, t: 24, b: 28 };
  const passo = (w - pad.l - pad.r) / Math.max(1, labels.length - 1);
  const { i: ativo, ocultas, alternar, eventos } = useLeitura(labels.length, (x) => Math.round((x * w - pad.l) / passo));
  const visiveis = series.filter((s) => !ocultas.includes(s.nome));
  const max = teto(Math.max(...visiveis.flatMap((s) => s.data), 0) * 1.08);
  const x = (i: number) => pad.l + i * passo;
  const y = (v: number) => pad.t + (height - pad.t - pad.b) * (1 - v / max);
  const path = (d: number[]) => d.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const ult = labels.length - 1;
  return (
    <>
      <div className="grafico">
        <svg className="chart" viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label={`${series.map((s) => s.nome).join(", ")}. Use as setas para ler cada ponto.`} {...eventos}>
          <Eixo max={max} w={w} y={y} l={pad.l} />
          {visiveis[0] && <path d={`${path(visiveis[0].data)} L${x(ult)},${y(0)} L${x(0)},${y(0)} Z`} fill={visiveis[0].cor} opacity="0.16" />}
          {ativo !== null && <line x1={x(ativo)} x2={x(ativo)} y1={pad.t - 8} y2={y(0)} stroke="var(--text-muted)" strokeDasharray="3 3" />}
          {visiveis.map((s) => (
            <g key={s.nome}>
              <path className="traco" d={path(s.data)} fill="none" stroke={s.cor} strokeWidth="3" strokeLinejoin="round" pathLength={1} />
              {s.data.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={ativo === i ? 7 : 4.5} fill={ativo === i ? s.cor : "var(--bg-elev)"} stroke={s.cor} strokeWidth="2.5" />)}
              {ativo === null && visiveis.length <= 3 && <text className="valor" x={x(ult) + 6} y={y(s.data[ult]!) - 10} textAnchor="end">{formatar(s.data[ult]!, unidade)}</text>}
            </g>
          ))}
          {labels.map((l, i) => <text key={l} x={x(i)} y={height - 8} textAnchor="middle">{l}</text>)}
        </svg>
        {ativo !== null && <Dica titulo={labels[ativo]!} anterior={labels[ativo - 1]} series={visiveis} i={ativo} unidade={unidade} esquerda={x(ativo) / w} />}
      </div>
      <Legenda itens={series} ocultas={ocultas} alternar={alternar} />
    </>
  );
}

// Rosca com o total no centro e a fatia de cada item na legenda.
export function Donut({ parts, centro = "por mês", unidade = "R$" }: { parts: { nome: string; valor: number; cor: string }[]; centro?: string; unidade?: string }) {
  const [ativo, setAtivo] = useState<string | null>(null);
  const soma = parts.reduce((a, b) => a + b.valor, 0);
  const total = soma || 1;
  const escolhida = parts.find((p) => p.nome === ativo);
  const r = 62, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="rosca">
      <svg viewBox="0 0 170 170" width="170" height="170" role="img" aria-label="Distribuição">
        <g transform="rotate(-90 85 85)">
          {parts.map((p) => {
            const len = (p.valor / total) * c;
            const el = <circle key={p.nome} cx="85" cy="85" r={r} fill="none" stroke={p.cor} strokeWidth={ativo === p.nome ? 34 : 28} opacity={ativo && ativo !== p.nome ? 0.35 : 1} strokeDasharray={`${Math.max(0, len - 2)} ${c - len + 2}`} strokeDashoffset={-off} onPointerEnter={() => setAtivo(p.nome)} onPointerLeave={() => setAtivo(null)} />;
            off += len;
            return el;
          })}
        </g>
        <text x="85" y="84" textAnchor="middle" className="rosca-total">{formatar(escolhida?.valor ?? soma, unidade)}</text>
        <text x="85" y="101" textAnchor="middle" className="rosca-sub">{escolhida?.nome ?? centro}</text>
      </svg>
      <ul>
        {parts.map((p) => (
          <li key={p.nome} className={ativo === p.nome ? "ativa" : undefined} onPointerEnter={() => setAtivo(p.nome)} onPointerLeave={() => setAtivo(null)}>
            <i style={{ background: p.cor }} />
            <span>{p.nome}</span>
            <b>{Math.round((p.valor / total) * 100)}%</b>
            <em>{formatar(p.valor, unidade)}</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Barras horizontais, boas para comparar itens com nome.
export function RankBars({ items, format }: { items: { nome: string; valor: number; cor?: string }[]; format: (v: number) => string }) {
  const max = Math.max(...items.map((i) => i.valor), 1);
  return (
    <ul className="rank">
      {items.map((i) => (
        <li key={i.nome}>
          <span>{i.nome}</span>
          <div className="rank-track"><div style={{ width: `${(i.valor / max) * 100}%`, background: i.cor }} /></div>
          <b>{format(i.valor)}</b>
        </li>
      ))}
    </ul>
  );
}

// Mini gráfico de tendência para os cartões do topo.
export function Spark({ data, cor = "var(--accent)" }: { data: number[]; cor?: string }) {
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 26}`);
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,32 ${pts.join(" ")} 100,32`} fill={cor} opacity="0.18" />
      <polyline points={pts.join(" ")} fill="none" stroke={cor} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
