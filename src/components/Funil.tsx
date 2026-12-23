"use client";
// Os dois desenhos do funil: o funil em si e o caminho das pessoas (Sankey), da origem até o fim.
import { useState } from "react";
import { pct } from "@/lib/format";

export type EtapaTotal = { chave: string; nome: string; total: number; cor: string };
export type OrigemTotal = { chave: string; nome: string; total: number };

const numero = (v: number) => v.toLocaleString("pt-BR");
const parte = (v: number, de: number) => (de ? pct(v / de, v / de < 0.1 ? 1 : 0) : "-");

/** Faixas centralizadas, na largura de cada etapa, ligadas uma à outra. */
export function Funil({ etapas }: { etapas: EtapaTotal[] }) {
  const topo = Math.max(...etapas.map((e) => e.total), 1);
  const largura = (v: number) => (v ? Math.max(1.5, (v / topo) * 100) : 0.4);
  return (
    <ol className="funil-forma">
      {etapas.map((e, i) => {
        const seguinte = etapas[i + 1];
        const a = (100 - largura(e.total)) / 2;
        const b = seguinte ? (100 - largura(seguinte.total)) / 2 : 0;
        return (
          <li key={e.chave}>
            <span className="funil-nome">{e.nome}</span>
            <span className="funil-faixa"><i style={{ width: `${largura(e.total)}%`, background: e.cor }} /></span>
            <span className="funil-valor">
              <strong>{numero(e.total)}</strong>
              {i > 0 && <small><span>{parte(e.total, etapas[i - 1]!.total)} da anterior</span> <span>{parte(e.total, etapas[0]!.total)} do início</span></small>}
            </span>
            {seguinte && <span className="funil-ligacao" aria-hidden="true" style={{ background: e.cor, clipPath: `polygon(${a}% 0, ${100 - a}% 0, ${100 - b}% 100%, ${b}% 100%)` }} />}
          </li>
        );
      })}
    </ol>
  );
}

type No = { x: number; y: number; h: number };
type Ligacao = { chave: string; de: string; para: string; valor: number; base: number; x0: number; y0: number; x1: number; y1: number; h: number; cor: string };

const fita = ({ x0, y0, x1, y1, h }: Ligacao) => {
  const m = (x0 + x1) / 2;
  return `M${x0},${y0} C${m},${y0} ${m},${y1} ${x1},${y1} L${x1},${y1 + h} C${m},${y1 + h} ${m},${y0 + h} ${x0},${y0 + h} Z`;
};

/** Nome em até duas linhas, para caber em cima da coluna. */
function emLinhas(nome: string, limite = 17): string[] {
  const linhas = [""];
  for (const palavra of nome.split(" ")) {
    const atual = linhas.at(-1)!;
    if (!atual) linhas[linhas.length - 1] = palavra;
    else if (`${atual} ${palavra}`.length <= limite) linhas[linhas.length - 1] = `${atual} ${palavra}`;
    else linhas.push(palavra);
  }
  return linhas.length > 2 ? [linhas[0]!, `${linhas[1]!.slice(0, limite - 1)}…`] : linhas;
}

export function Sankey({ origens, etapas }: { origens: OrigemTotal[]; etapas: EtapaTotal[] }) {
  const [lida, setLida] = useState<Ligacao | null>(null);
  if (!etapas[0]?.total) return <p style={{ color: "var(--text-muted)" }}>Ainda não há visitas contadas neste período.</p>;

  const passo = 148, larg = 12, esquerda = 150, topo = 48, vaoOrigem = 12, vaoPerda = 40;
  const perdas = etapas.map((e, i) => (i ? Math.max(0, etapas[i - 1]!.total - e.total) : 0));
  const comOrigem = origens.filter((o) => o.total > 0);
  const maiorEtapa = Math.max(...etapas.map((e) => e.total));
  const k = 280 / Math.max(maiorEtapa + Math.max(...perdas), comOrigem.reduce((a, o) => a + o.total, 0));
  const altura = (v: number) => (v ? Math.max(2, v * k) : 0);
  const base = topo + altura(maiorEtapa) + vaoPerda;

  const nos: No[] = etapas.map((e, i) => ({ x: esquerda + passo * (i + 1) - 40, y: topo, h: altura(e.total) }));
  let y = topo;
  const fontes = comOrigem.map((o) => {
    const no = { ...o, x: esquerda - larg, y, h: altura(o.total) };
    y += Math.max(no.h, 26) + vaoOrigem;
    return no;
  });

  const ligacoes: Ligacao[] = [];
  let chegada = nos[0]!.y;
  for (const f of fontes) {
    ligacoes.push({ chave: `o-${f.chave}`, de: f.nome, para: etapas[0]!.nome, valor: f.total, base: etapas[0]!.total, x0: f.x + larg, y0: f.y, x1: nos[0]!.x, y1: chegada, h: f.h, cor: etapas[0]!.cor });
    chegada += f.h;
  }
  etapas.slice(1).forEach((e, j) => {
    const de = etapas[j]!, a = nos[j]!, b = nos[j + 1]!;
    const seguiu = Math.min(de.total, e.total);
    ligacoes.push({ chave: `s-${e.chave}`, de: de.nome, para: e.nome, valor: seguiu, base: de.total, x0: a.x + larg, y0: a.y, x1: b.x, y1: b.y, h: altura(seguiu), cor: de.cor });
    if (perdas[j + 1]) ligacoes.push({ chave: `p-${e.chave}`, de: de.nome, para: "quem parou", valor: perdas[j + 1]!, base: de.total, x0: a.x + larg, y0: a.y + altura(seguiu), x1: b.x, y1: base, h: altura(perdas[j + 1]!), cor: "var(--text-muted)" });
  });

  const w = nos.at(-1)!.x + 100;
  const h = Math.max(y, base + altura(Math.max(...perdas)) + 24);

  return (
    <>
      <div className="sankey">
        <svg className="chart" viewBox={`0 0 ${w} ${h}`} width="100%" style={{ minWidth: Math.min(w, 760) }} role="img" aria-label={`Caminho das pessoas: ${etapas.map((e) => `${e.nome} ${numero(e.total)}`).join(", ")}.`}>
          {ligacoes.map((l) => (
            <path key={l.chave} d={fita(l)} fill={l.cor} opacity={lida ? (lida.chave === l.chave ? 0.75 : 0.14) : l.para === "quem parou" ? 0.18 : 0.38} tabIndex={0}
              onPointerEnter={() => setLida(l)} onPointerLeave={() => setLida(null)} onFocus={() => setLida(l)} onBlur={() => setLida(null)}>
              <title>{`${l.de} para ${l.para}: ${numero(l.valor)}`}</title>
            </path>
          ))}
          {fontes.map((f) => (
            <g key={f.chave}>
              <rect x={f.x} y={f.y} width={larg} height={f.h} rx="2" fill="var(--text-muted)" />
              <text x={f.x - 8} y={f.y + 10} textAnchor="end">{f.nome}</text>
              <text className="valor" x={f.x - 8} y={f.y + 25} textAnchor="end">{numero(f.total)}</text>
            </g>
          ))}
          {etapas.map((e, i) => {
            const no = nos[i]!;
            const linhas = emLinhas(e.nome);
            return (
              <g key={e.chave}>
                <rect x={no.x} y={no.y} width={larg} height={no.h || 2} rx="2" fill={e.cor} />
                {linhas.map((t, j) => <text key={j} x={no.x + larg / 2} y={no.y - 22 - (linhas.length - 1 - j) * 13} textAnchor="middle">{t}</text>)}
                <text className="valor" x={no.x + larg / 2} y={no.y - 7} textAnchor="middle">{numero(e.total)}</text>
                {perdas[i]! > 0 && (
                  <>
                    <rect x={no.x} y={base} width={larg} height={altura(perdas[i]!)} rx="2" fill="var(--text-muted)" />
                    <text x={no.x + larg / 2} y={base + altura(perdas[i]!) + 15} textAnchor="middle">{numero(perdas[i]!)} pararam</text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="funil-resumo" role="status">
        {lida ? `${lida.de} para ${lida.para}: ${numero(lida.valor)} (${parte(lida.valor, lida.base)})` : "Passe o mouse ou toque em uma faixa para ler o número."}
      </p>
    </>
  );
}
