"use client";
// Desenhos da tela do funil: o funil com as saídas, o caminho de cada origem (Sankey) e a evolução.
import { Fragment, useState } from "react";
import { pct } from "@/lib/format";

export type EtapaTotal = { chave: string; nome: string; total: number };
/** Uma origem com o total dela em cada etapa, na mesma ordem das etapas. */
export type OrigemValores = { chave: string; nome: string; cor: string; valores: number[] };
/** A divisão no clique: um ramo termina em quem já tinha conta, outro em quem não entrou. */
export type Ramos = { jaTinham: number; clientes: number; naoEntrou: number; motivos: [string, number][] };

export const numero = (v: number) => v.toLocaleString("pt-BR");
export const parte = (v: number, de: number) => (de ? pct(v / de, v / de < 0.1 ? 1 : 0) : "-");

/** Uma faixa por etapa. O que sai do caminho aparece dos lados, entre uma etapa e a outra. */
export function Funil({ etapas, ramos, cor }: { etapas: EtapaTotal[]; ramos?: Ramos; cor: string }) {
  const topo = Math.max(...etapas.map((e) => e.total), 1);
  // largura mínima para o número caber dentro; quem manda na leitura é o número
  const largura = (v: number) => 18 + 82 * (v / topo);
  return (
    <ol className="funil">
      {etapas.map((e, i) => {
        const seguinte = etapas[i + 1];
        const anterior = etapas[i - 1];
        const divide = Boolean(ramos) && e.chave === "clique" && seguinte?.chave === "conta";
        const depoisDaDivisao = Boolean(ramos) && e.chave === "conta" && anterior?.chave === "clique";
        const base = depoisDaDivisao ? Math.max(0, anterior!.total - ramos!.jaTinham) : (anterior?.total ?? 0);
        const pararam = seguinte ? Math.max(0, e.total - seguinte.total) : 0;
        const a = (100 - largura(e.total)) / 2;
        const b = seguinte ? (100 - largura(seguinte.total)) / 2 : 0;
        return (
          <Fragment key={e.chave}>
            <li className="funil-etapa">
              <span className="funil-nome">{e.nome}</span>
              <span className="funil-faixa">
                <span className={e.total ? "funil-bloco" : "funil-bloco vazio"} style={{ width: `${largura(e.total)}%`, ...(e.total ? { background: cor } : {}) }}>
                  {numero(e.total)}
                </span>
              </span>
              <span className="funil-taxa">
                {i > 0 && base > 0 && e.total <= base && (
                  <>
                    <strong>{parte(e.total, base)}</strong> {depoisDaDivisao ? "de quem podia criar" : "da etapa anterior"}
                  </>
                )}
              </span>
            </li>
            {seguinte && (
              <li className={divide ? "funil-passagem divide" : "funil-passagem"}>
                <span className="funil-lado">
                  {divide && (
                    <span className="funil-saida conta-antiga">
                      <strong>{numero(ramos!.jaTinham)}</strong> já {ramos!.jaTinham === 1 ? "tinha" : "tinham"} conta e {ramos!.jaTinham === 1 ? "entrou" : "entraram"}
                      {ramos!.clientes > 0 && <small>{numero(ramos!.clientes)} como cliente</small>}
                    </span>
                  )}
                </span>
                <span className="funil-ligacao" aria-hidden="true" style={{ background: cor, clipPath: `polygon(${a}% 0, ${100 - a}% 0, ${100 - b}% 100%, ${b}% 100%)` }} />
                <span className="funil-lado">
                  {divide ? (
                    <span className="funil-saida">
                      <strong>{numero(ramos!.naoEntrou)}</strong> não {ramos!.naoEntrou === 1 ? "entrou" : "entraram"}
                      {ramos!.motivos.map(([m, v]) => <small key={m}>{m}: {numero(v)}</small>)}
                    </span>
                  ) : (
                    pararam > 0 && (
                      <span className="funil-saida">
                        <strong>{numero(pararam)}</strong> {pararam === 1 ? "parou" : "pararam"} aqui
                      </span>
                    )
                  )}
                </span>
              </li>
            )}
          </Fragment>
        );
      })}
    </ol>
  );
}

type Ligacao = { chave: string; texto: string; valor: number; x0: number; y0: number; x1: number; y1: number; h: number; cor: string; forca: number };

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

const NEUTRO = "var(--text-muted)";

/** Cada origem tem a sua cor do começo ao fim. O que sai do caminho desce em cinza. */
export function Sankey({ etapas, origens, jaTinham = 0 }: { etapas: EtapaTotal[]; origens: OrigemValores[]; jaTinham?: number }) {
  const [lida, setLida] = useState<Ligacao | null>(null);
  if (!etapas[0]?.total) return <p style={{ color: "var(--text-muted)" }}>Ainda não há visitas contadas neste período.</p>;

  const passo = 132, larg = 10, esquerda = 130, topo = 46, vao = 14;
  const com = origens.filter((o) => o.valores[0]! > 0);
  // quem já tinha conta sai do clique para um ramo próprio, não é perda
  const lado = etapas.map((_, i) => (etapas[i - 1]?.chave === "clique" ? Math.min(jaTinham, etapas[i - 1]!.total) : 0));
  const perdas = etapas.map((e, i) => (i ? Math.max(0, etapas[i - 1]!.total - e.total - lado[i]!) : 0));
  const maior = Math.max(...etapas.map((e) => e.total));
  const k = 230 / Math.max(maior + Math.max(...etapas.map((_, i) => lado[i]! + perdas[i]!)), 1);
  const altura = (v: number) => (v ? Math.max(3, v * k) : 0);
  const x = (i: number) => esquerda + passo * i + 40;
  const base = topo + altura(maior) + 36;
  const yPerda = (i: number) => base + (lado[i] ? altura(lado[i]!) + 34 : 0);

  const ligacoes: Ligacao[] = [];
  let yOrigem = topo;
  let chegada = topo;
  const fontes = com.map((o) => {
    const h = altura(o.valores[0]!);
    const no = { ...o, y: yOrigem, h };
    ligacoes.push({ chave: `o-${o.chave}`, texto: `${o.nome}: ${etapas[0]!.nome}`, valor: o.valores[0]!, x0: esquerda + larg, y0: yOrigem, x1: x(0), y1: chegada, h, cor: o.cor, forca: 0.55 });
    yOrigem += Math.max(h, 28) + vao;
    chegada += h;
    return no;
  });

  etapas.slice(1).forEach((e, j) => {
    const i = j + 1;
    const de = etapas[j]!;
    let saida = topo;
    let entrada = topo;
    let restante = Math.max(0, Math.min(de.total - lado[i]!, e.total));
    for (const o of com) {
      const segue = Math.min(o.valores[j]!, o.valores[i]!, restante);
      if (!segue) continue;
      restante -= segue;
      const h = altura(segue);
      ligacoes.push({ chave: `${o.chave}-${e.chave}`, texto: `${o.nome}: de ${de.nome} para ${e.nome}`, valor: segue, x0: x(j) + larg, y0: saida, x1: x(i), y1: entrada, h, cor: o.cor, forca: 0.55 });
      saida += h;
      entrada += h;
    }
    if (lado[i]) {
      ligacoes.push({ chave: "ja-tinham", texto: "Já tinham conta e entraram", valor: lado[i]!, x0: x(j) + larg, y0: saida, x1: x(i), y1: base, h: altura(lado[i]!), cor: NEUTRO, forca: 0.45 });
      saida += altura(lado[i]!);
    }
    if (perdas[i]) ligacoes.push({ chave: `p-${e.chave}`, texto: `${lado[i] ? "Não entraram" : `Pararam em ${de.nome}`}`, valor: perdas[i]!, x0: x(j) + larg, y0: saida, x1: x(i), y1: yPerda(i), h: altura(perdas[i]!), cor: NEUTRO, forca: 0.18 });
  });

  const w = x(etapas.length - 1) + 90;
  const h = Math.max(yOrigem, ...etapas.map((_, i) => yPerda(i) + altura(perdas[i]!) + 24));

  return (
    <>
      <div className="sankey">
        <svg className="chart sankey-desenho" viewBox={`0 0 ${w} ${h}`} width="100%" style={{ minWidth: Math.min(w, 760) }} role="img" aria-label={`Caminho das pessoas: ${etapas.map((e) => `${e.nome} ${numero(e.total)}`).join(", ")}.`}>
          {ligacoes.map((l) => (
            <path key={l.chave} d={fita(l)} fill={l.cor} opacity={lida ? (lida.chave === l.chave ? 0.9 : 0.12) : l.forca} tabIndex={0}
              onPointerEnter={() => setLida(l)} onPointerLeave={() => setLida(null)} onFocus={() => setLida(l)} onBlur={() => setLida(null)}>
              <title>{`${l.texto}: ${numero(l.valor)}`}</title>
            </path>
          ))}
          {fontes.map((f) => (
            <g key={f.chave}>
              <rect x={esquerda} y={f.y} width={larg} height={f.h} rx="2" fill={f.cor} />
              <text x={esquerda - 8} y={f.y + 9} textAnchor="end">{f.nome}</text>
              <text className="valor" x={esquerda - 8} y={f.y + 24} textAnchor="end">{numero(f.valores[0]!)}</text>
            </g>
          ))}
          {etapas.map((e, i) => {
            const linhas = emLinhas(e.nome);
            return (
              <g key={e.chave}>
                <rect x={x(i)} y={topo} width={larg} height={altura(e.total) || 2} rx="2" fill="var(--text)" opacity={e.total ? 0.85 : 0.3} />
                {linhas.map((t, j) => <text key={j} x={x(i) + larg / 2} y={topo - 21 - (linhas.length - 1 - j) * 13} textAnchor="middle">{t}</text>)}
                <text className="valor" x={x(i) + larg / 2} y={topo - 7} textAnchor="middle">{numero(e.total)}</text>
                {lado[i]! > 0 && (
                  <>
                    <rect x={x(i)} y={base} width={larg} height={altura(lado[i]!)} rx="2" fill={NEUTRO} />
                    <text x={x(i) + larg / 2} y={base + altura(lado[i]!) + 15} textAnchor="middle">{numero(lado[i]!)} já {lado[i] === 1 ? "tinha" : "tinham"} conta</text>
                  </>
                )}
                {perdas[i]! > 0 && (
                  <>
                    <rect x={x(i)} y={yPerda(i)} width={larg} height={altura(perdas[i]!)} rx="2" fill={NEUTRO} />
                    <text x={x(i) + larg / 2} y={yPerda(i) + altura(perdas[i]!) + 15} textAnchor="middle">{numero(perdas[i]!)} {lado[i] ? "não entraram" : "pararam"}</text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="funil-nota" role="status">{lida ? `${lida.texto}: ${numero(lida.valor)}` : "Passe o mouse ou toque em uma faixa para ler o número."}</p>
      <ul className="funil-legenda">
        {com.map((o) => <li key={o.chave}><i style={{ background: o.cor }} />{o.nome}</li>)}
      </ul>
    </>
  );
}

/** Uma série por quadro, cada um na sua escala, para os números pequenos não sumirem. */
export function Evolucao({ nome, cor, rotulos, valores }: { nome: string; cor: string; rotulos: string[]; valores: number[] }) {
  const [i, setI] = useState<number | null>(null);
  const max = Math.max(...valores, 1);
  const total = valores.reduce((a, v) => a + v, 0);
  return (
    <figure className="evolucao">
      <figcaption>
        <span>{nome}</span>
        <strong>{numero(i === null ? total : valores[i]!)}</strong>
        <small>{i === null ? "no período" : rotulos[i]}</small>
      </figcaption>
      <div className="evolucao-barras" onPointerLeave={() => setI(null)}>
        {valores.map((v, j) => (
          <button key={rotulos[j]} type="button" aria-label={`${rotulos[j]}: ${numero(v)}`} onPointerEnter={() => setI(j)} onFocus={() => setI(j)} onBlur={() => setI(null)} onClick={() => setI(j)}>
            <i style={{ height: `${(v / max) * 100}%`, background: cor, opacity: i === null || i === j ? 1 : 0.4 }} />
          </button>
        ))}
      </div>
      <div className="evolucao-eixo">
        <span>{rotulos[0]}</span>
        {rotulos.length > 1 && <span>{rotulos.at(-1)}</span>}
      </div>
    </figure>
  );
}
