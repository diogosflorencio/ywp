"use client";

import { useState } from "react";
import { brl } from "@/lib/format";

export default function Calculadora({ receitaInicial, acumulado }: { receitaInicial: number; acumulado: number }) {
  const [receita, setReceita] = useState(receitaInicial);
  const [aliquota, setAliquota] = useState(6);
  const [limite, setLimite] = useState(81000);
  const imposto = (receita * aliquota) / 100;
  const uso = limite > 0 ? (acumulado / limite) * 100 : 0;
  return (
    <div className="grid-2">
      <div className="card">
        <h3>Estimativa mensal</h3>
        <div className="field">
          <label htmlFor="rec">Receita bruta do mês (R$)</label>
          <input id="rec" className="input" type="number" min={0} value={receita} onChange={(e) => setReceita(Number(e.target.value))} />
        </div>
        <div className="field">
          <label htmlFor="al">Alíquota efetiva (%)</label>
          <input id="al" className="input" type="number" min={0} step={0.1} value={aliquota} onChange={(e) => setAliquota(Number(e.target.value))} />
        </div>
        <table className="t"><tbody>
          <tr><td>Imposto estimado</td><td className="num"><strong>{brl(imposto)}</strong></td></tr>
          <tr><td>Receita líquida</td><td className="num">{brl(receita - imposto)}</td></tr>
        </tbody></table>
      </div>
      <div className="card">
        <h3>Limite anual do enquadramento</h3>
        <div className="field">
          <label htmlFor="lim">Limite anual (R$)</label>
          <input id="lim" className="input" type="number" min={0} step={1000} value={limite} onChange={(e) => setLimite(Number(e.target.value))} />
        </div>
        <div className="meter" role="progressbar" aria-valuenow={Math.round(uso)} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${Math.min(100, uso)}%`, background: uso > 80 ? "var(--warn)" : "var(--accent)" }} />
        </div>
        <p style={{ marginTop: 10, fontSize: 14 }}>{brl(acumulado)} faturados, {Math.round(uso)}% do limite.</p>
        <p style={{ marginTop: 12, fontSize: 13, color: "var(--text-muted)" }}>
          Alíquota e limite são informados à mão. Confirme os dois com a contabilidade.
        </p>
      </div>
    </div>
  );
}
