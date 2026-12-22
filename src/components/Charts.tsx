// Gráficos em SVG, sem dependências. Cores vêm do tema.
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

function Legenda({ itens }: { itens: { nome: string; cor: string }[] }) {
  return <div className="legend">{itens.map((s) => <span key={s.nome}><i style={{ background: s.cor }} />{s.nome}</span>)}</div>;
}

// Barras empilhadas: cada cor é um produto, com o total em cima.
export function StackedBars({ series, labels, height = 280 }: { series: { nome: string; cor: string; data: number[] }[]; labels: string[]; height?: number }) {
  const w = 640, pad = { l: 52, r: 8, t: 24, b: 28 };
  const totais = labels.map((_, i) => series.reduce((a, s) => a + s.data[i], 0));
  const max = teto(Math.max(...totais) * 1.05);
  const y = (v: number) => pad.t + (height - pad.t - pad.b) * (1 - v / max);
  const bw = (w - pad.l - pad.r) / labels.length;
  return (
    <>
      <svg className="chart" viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label="Receita por produto em cada mês">
        <Eixo max={max} w={w} y={y} l={pad.l} />
        {labels.map((l, i) => {
          let base = 0;
          return (
            <g key={l} className="coluna">
              {series.map((s) => {
                const v = s.data[i];
                if (!v) return null;
                const topo = y(base + v), h = y(base) - topo;
                base += v;
                return <rect key={s.nome} x={pad.l + i * bw + bw * 0.22} y={topo} width={bw * 0.56} height={Math.max(0, h - 1.5)} rx="2" fill={s.cor}><title>{`${s.nome}, ${l}: ${reais(v)}`}</title></rect>;
              })}
              <text className="valor" x={pad.l + i * bw + bw / 2} y={y(totais[i]) - 8} textAnchor="middle">{curto(totais[i])}</text>
              <text x={pad.l + i * bw + bw / 2} y={height - 8} textAnchor="middle">{l}</text>
            </g>
          );
        })}
      </svg>
      <Legenda itens={series} />
    </>
  );
}

// Linhas no mesmo eixo, com área preenchida na primeira e o último valor marcado.
export function LineChart({ series, labels, height = 280, unidade = "R$" }: { series: { nome: string; cor: string; data: number[] }[]; labels: string[]; height?: number; unidade?: string }) {
  const w = 640, pad = { l: 52, r: 24, t: 24, b: 28 };
  const max = teto(Math.max(...series.flatMap((s) => s.data)) * 1.08);
  const x = (i: number) => pad.l + (i * (w - pad.l - pad.r)) / (labels.length - 1);
  const y = (v: number) => pad.t + (height - pad.t - pad.b) * (1 - v / max);
  const path = (d: number[]) => d.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const ult = labels.length - 1;
  return (
    <>
      <svg className="chart" viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label={series.map((s) => s.nome).join(", ")}>
        <Eixo max={max} w={w} y={y} l={pad.l} />
        <path d={`${path(series[0].data)} L${x(ult)},${y(0)} L${x(0)},${y(0)} Z`} fill={series[0].cor} opacity="0.16" />
        {series.map((s) => (
          <g key={s.nome}>
            <path className="traco" d={path(s.data)} fill="none" stroke={s.cor} strokeWidth="3" strokeLinejoin="round" pathLength={1} />
            {s.data.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="4.5" fill="var(--bg-elev)" stroke={s.cor} strokeWidth="2.5"><title>{`${s.nome}, ${labels[i]}: ${formatar(v, unidade)}`}</title></circle>)}
            <text className="valor" x={x(ult) + 6} y={y(s.data[ult]) - 10} textAnchor="end">{formatar(s.data[ult], unidade)}</text>
          </g>
        ))}
        {labels.map((l, i) => <text key={l} x={x(i)} y={height - 8} textAnchor="middle">{l}</text>)}
      </svg>
      <Legenda itens={series} />
    </>
  );
}

// Rosca com o total no centro e a fatia de cada item na legenda.
export function Donut({ parts, centro = "por mês", unidade = "R$" }: { parts: { nome: string; valor: number; cor: string }[]; centro?: string; unidade?: string }) {
  const total = parts.reduce((a, b) => a + b.valor, 0) || 1;
  const r = 62, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="rosca">
      <svg viewBox="0 0 170 170" width="170" height="170" role="img" aria-label="Distribuição por categoria">
        <g transform="rotate(-90 85 85)">
          {parts.map((p) => {
            const len = (p.valor / total) * c;
            const el = <circle key={p.nome} cx="85" cy="85" r={r} fill="none" stroke={p.cor} strokeWidth="28" strokeDasharray={`${Math.max(0, len - 2)} ${c - len + 2}`} strokeDashoffset={-off}><title>{`${p.nome}: ${formatar(p.valor, unidade)}`}</title></circle>;
            off += len;
            return el;
          })}
        </g>
        <text x="85" y="84" textAnchor="middle" className="rosca-total">{formatar(parts.reduce((a, b) => a + b.valor, 0), unidade)}</text>
        <text x="85" y="101" textAnchor="middle" className="rosca-sub">{centro}</text>
      </svg>
      <ul>
        {parts.map((p) => (
          <li key={p.nome}>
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
