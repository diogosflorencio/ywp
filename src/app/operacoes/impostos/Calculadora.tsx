"use client";

import { useState } from "react";
import { brl } from "@/lib/format";

// Cenários para comparar. As alíquotas são o ponto de partida de cada faixa.
const cenarios = [
  { nome: "Recebendo no CPF", aliquota: 27.5, nota: "Teto da tabela do IR para quem já tem outra renda." },
  { nome: "Simples, Anexo V", aliquota: 15.5, nota: "Software sem pró-labore suficiente para o Fator R." },
  { nome: "Simples, Anexo III", aliquota: 6, nota: "Com Fator R de 28%. Soma INSS e IR do pró-labore." },
];

export default function Calculadora({ receitaInicial, acumulado, historico, meses, limiteInicial = 81000, custos = 0, taxas = 0 }: { receitaInicial: number; acumulado: number; historico: number[]; meses: string[]; limiteInicial?: number; custos?: number; taxas?: number }) {
  const [receita, setReceita] = useState(receitaInicial);
  const [escolhido, setEscolhido] = useState(2);
  const [limite, setLimite] = useState(limiteInicial);
  const c = cenarios[escolhido];
  const imposto = (receita * c.aliquota) / 100;
  const proLabore = escolhido === 2 ? receita * 0.28 : 0;
  const inss = proLabore * 0.11;
  const total = imposto + inss;
  const uso = limite > 0 ? (acumulado / limite) * 100 : 0;
  const fatias = [
    { nome: "Imposto", valor: imposto, cor: "#ff7a8a" },
    { nome: "INSS do pró-labore", valor: inss, cor: "#ffb454" },
    { nome: "Custos e taxas do mês", valor: custos + taxas, cor: "#5fc9ff" },
    { nome: "Sobra", valor: Math.max(0, receita - total - custos - taxas), cor: "#6fe3b2" },
  ];

  return (
    <>
      <div className="cenarios">
        {cenarios.map((x, i) => (
          <button key={x.nome} type="button" className="cenario" aria-pressed={i === escolhido} onClick={() => setEscolhido(i)}>
            <span>{x.nome}</span>
            <strong>{brl((receita * x.aliquota) / 100 + (i === 2 ? receita * 0.28 * 0.11 : 0))}</strong>
            <span>{x.aliquota.toLocaleString("pt-BR")}% no mês. {x.nota}</span>
          </button>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Para onde vai o dinheiro</h3>
          <div className="field">
            <label htmlFor="rec">Receita bruta do mês (R$)</label>
            <input id="rec" className="input" type="number" min={0} step={100} value={receita} onChange={(e) => setReceita(Number(e.target.value))} />
          </div>
          <input type="range" min={0} max={30000} step={100} value={receita} onChange={(e) => setReceita(Number(e.target.value))} aria-label="Ajustar receita" style={{ width: "100%", accentColor: "var(--accent)", marginBottom: 14 }} />
          <div className="divisao" aria-hidden="true">
            {fatias.map((f) => <div key={f.nome} style={{ width: `${receita ? (f.valor / receita) * 100 : 0}%`, background: f.cor }} />)}
          </div>
          <table className="t"><tbody>
            {fatias.map((f) => (
              <tr key={f.nome}>
                <td><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: f.cor, marginRight: 8 }} />{f.nome}</td>
                <td className="num">{receita ? Math.round((f.valor / receita) * 100) : 0}%</td>
                <td className="num"><strong>{brl(f.valor)}</strong></td>
              </tr>
            ))}
            {proLabore > 0 && <tr><td colSpan={2}>Pró-labore mínimo para o Fator R (28%)</td><td className="num">{brl(proLabore)}</td></tr>}
          </tbody></table>
          <p className="nota-rodape">Custos vêm do que está cadastrado em Custos. Falta descontar o IR do pró-labore, que depende do valor.</p>
        </div>

        <div className="card">
          <h3>Limite anual do enquadramento</h3>
          <div className="field">
            <label htmlFor="lim">Limite anual (R$)</label>
            <input id="lim" className="input" type="number" min={0} step={1000} value={limite} onChange={(e) => setLimite(Number(e.target.value))} />
          </div>
          <div className="meter" role="progressbar" aria-label="Uso do limite anual" aria-valuenow={Math.round(uso)} aria-valuemin={0} aria-valuemax={100}>
            <div style={{ width: `${Math.min(100, uso)}%`, background: uso > 80 ? "var(--warn)" : "var(--accent)" }} />
          </div>
          <table className="t" style={{ marginTop: 14 }}><tbody>
            <tr><td>Faturado</td><td className="num">{brl(acumulado)} ({Math.round(uso)}%)</td></tr>
            <tr><td>Ainda cabe</td><td className="num">{brl(Math.max(0, limite - acumulado))}</td></tr>
            <tr><td>Meses até o limite, no ritmo atual</td><td className="num">{receita > 0 ? Math.max(0, Math.floor((limite - acumulado) / receita)) : "-"}</td></tr>
          </tbody></table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card table-wrap">
          <h3>Mês a mês, no cenário escolhido</h3>
          <table className="t">
            <thead><tr><th>Mês</th><th className="num">Receita</th><th className="num">Imposto</th><th className="num">Depois do imposto</th></tr></thead>
            <tbody>
              {meses.map((m, i) => {
                const t = (historico[i] * c.aliquota) / 100 + (escolhido === 2 ? historico[i] * 0.28 * 0.11 : 0);
                return <tr key={m}><td>{m}</td><td className="num">{brl(historico[i])}</td><td className="num">{brl(t)}</td><td className="num">{brl(historico[i] - t)}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Rotina fiscal</h3>
          <ol className="passos">
            <li><b>A cada venda</b><div>Emitir a nota<span>NFS-e no emissor nacional, pelo CNPJ da empresa.</span></div></li>
            <li><b>Todo mês</b><div>Fechar o faturamento<span>Conferir extrato, notas e reembolsos. O imposto vale sobre tudo o que entrou.</span></div></li>
            <li><b>Dia 20</b><div>Pagar o DAS<span>É a guia única do Simples Nacional, sobre o faturamento do mês anterior.</span></div></li>
            <li><b>Dia 20</b><div>INSS do pró-labore<span>Pró-labore é o salário do sócio. A empresa recolhe 11% dele para a previdência, em guia feita pela contabilidade.</span></div></li>
            <li><b>Até março</b><div>Declaração anual da empresa<span>No Simples, é a DEFIS.</span></div></li>
            <li><b>Março a maio</b><div>Imposto de Renda pessoa física<span>A sua declaração, separada da empresa.</span></div></li>
            <li><b>Enquanto receber no CPF</b><div>Carnê-leão<span>É o Imposto de Renda que a própria pessoa calcula e paga todo mês quando recebe de outras pessoas. Como o dinheiro hoje cai no seu CPF, ele pode valer para você. Confirme com um contador, inclusive sobre o que muda quando os pagamentos passarem para a conta do CNPJ.</span></div></li>
          </ol>
        </div>
      </div>
      <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Estimativa simplificada para planejar. Enquadramento, alíquotas, limites e datas precisam ser confirmados com a contabilidade.</p>
    </>
  );
}
