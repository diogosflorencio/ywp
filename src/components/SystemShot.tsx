import type { Sistema } from "@/lib/empresa";

// Imagem de cada sistema: o print real, quando existe, ou uma tela ilustrativa.
const hues: Record<string, number> = { obrando: 32, pagga: 150, turmma: 265, estoquee: 12, clinnica: 195, eventtos: 335 };

export default function SystemShot({ s, className = "" }: { s: Sistema; className?: string }) {
  if (s.prints[0]) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`shot ${className}`} src={s.prints[0].src} alt={`Tela do ${s.nome}`} loading="lazy" />;
  }
  const h = hues[s.slug] ?? 170;
  const c1 = `hsl(${h} 62% 58%)`, c2 = `hsl(${h} 45% 34%)`, c3 = `hsl(${h} 30% 20%)`;
  const bars = [38, 62, 48, 80, 58, 92, 70];
  return (
    <svg className={`shot shot-mock ${className}`} viewBox="0 0 320 200" role="img" aria-label={`Ilustração do ${s.nome}`} preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="200" fill="#111715" />
      <rect x="0" y="0" width="56" height="200" fill="#0e1311" />
      <rect x="14" y="16" width="28" height="8" rx="3" fill={c1} />
      {[44, 62, 80, 98].map((y, i) => <rect key={y} x="14" y={y} width={i === 0 ? 28 : 22} height="6" rx="3" fill={i === 0 ? c2 : "#26302c"} />)}
      <rect x="72" y="16" width="90" height="10" rx="4" fill="#26302c" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={72 + i * 80} y="40" width="72" height="42" rx="6" fill="#161d1a" stroke="#27302d" />
          <rect x={82 + i * 80} y="50" width="30" height="5" rx="2" fill="#3a4540" />
          <rect x={82 + i * 80} y="62" width={34 + i * 6} height="10" rx="3" fill={i === 0 ? c1 : c2} />
        </g>
      ))}
      <rect x="72" y="94" width="168" height="92" rx="6" fill="#161d1a" stroke="#27302d" />
      {bars.map((b, i) => <rect key={i} x={86 + i * 21} y={176 - b * 0.72} width="12" height={b * 0.72} rx="2" fill={i % 3 === 1 ? c1 : c2} />)}
      <rect x="250" y="94" width="58" height="92" rx="6" fill="#161d1a" stroke="#27302d" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <circle cx="262" cy={110 + i * 17} r="4" fill={c3} stroke={c1} />
          <rect x="272" y={107 + i * 17} width={26 - (i % 2) * 8} height="5" rx="2" fill="#3a4540" />
        </g>
      ))}
    </svg>
  );
}
