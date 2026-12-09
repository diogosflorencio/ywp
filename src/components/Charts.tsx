// Gráficos simples em SVG, sem dependências. Cores vêm do tema.
export function BarChart({ data, labels, height = 220 }: { data: number[]; labels: string[]; height?: number }) {
  const w = 560, pad = { l: 8, r: 8, t: 12, b: 26 };
  const max = Math.max(...data, 1);
  const bw = (w - pad.l - pad.r) / data.length;
  return (
    <svg className="chart" viewBox={`0 0 ${w} ${height}`} width="100%" role="img" aria-label="Gráfico de barras">
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <line key={g} x1={pad.l} x2={w - pad.r} y1={pad.t + (height - pad.t - pad.b) * (1 - g)} y2={pad.t + (height - pad.t - pad.b) * (1 - g)} stroke="var(--border)" strokeWidth="1" />
      ))}
      {data.map((v, i) => {
        const bh = ((height - pad.t - pad.b) * v) / max;
        return (
          <g key={i}>
            <rect x={pad.l + i * bw + bw * 0.2} y={height - pad.b - bh} width={bw * 0.6} height={bh} rx="3" fill="var(--accent)" />
            <text x={pad.l + i * bw + bw / 2} y={height - 8} textAnchor="middle">{labels[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ parts }: { parts: { nome: string; valor: number; cor: string }[] }) {
  const total = parts.reduce((a, b) => a + b.valor, 0) || 1;
  const r = 52, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
      <svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="Distribuição de custos">
        <g transform="rotate(-90 70 70)">
          {parts.map((p) => {
            const len = (p.valor / total) * c;
            const el = <circle key={p.nome} cx="70" cy="70" r={r} fill="none" stroke={p.cor} strokeWidth="22" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} />;
            off += len;
            return el;
          })}
        </g>
      </svg>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6, fontSize: 14 }}>
        {parts.map((p) => (
          <li key={p.nome} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: p.cor, display: "inline-block" }} />
            {p.nome}
          </li>
        ))}
      </ul>
    </div>
  );
}
