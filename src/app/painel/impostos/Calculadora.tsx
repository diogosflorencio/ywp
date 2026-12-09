"use client";

import { useState } from "react";
import { brl } from "@/lib/format";

export default function Calculadora() {
  const [receita, setReceita] = useState(5000);
  const [aliquota, setAliquota] = useState(6);
  const imposto = (receita * aliquota) / 100;
  return (
    <div className="card" style={{ maxWidth: 520 }}>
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
      <p style={{ marginTop: 12, fontSize: 13, color: "var(--text-muted)" }}>
        A alíquota é informada à mão. Confirme o enquadramento e as faixas com a contabilidade.
      </p>
    </div>
  );
}
