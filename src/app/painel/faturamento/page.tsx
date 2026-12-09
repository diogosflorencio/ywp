import { BarChart } from "@/components/Charts";
import { brl } from "@/lib/format";

const meses = ["Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const linhas = [
  { sistema: "Catallogo", valores: [800, 1200, 1700, 2200, 2700, 3200] },
  { sistema: "Agenndo", valores: [400, 700, 900, 1200, 1600, 2000] },
];
const total = meses.map((_, i) => linhas.reduce((a, l) => a + l.valores[i], 0));

export default function Faturamento() {
  return (
    <>
      <div className="page-head">
        <div><h1>Faturamento</h1><p>Receita por sistema e acumulado do ano.</p></div>
      </div>
      <div className="card" style={{ marginBottom: 14 }}><h3>Receita total por mês</h3><BarChart data={total} labels={meses} /></div>
      <div className="card">
        <table className="t">
          <thead><tr><th>Sistema</th>{meses.map((m) => <th key={m} className="num">{m}</th>)}</tr></thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.sistema}><td>{l.sistema}</td>{l.valores.map((v, i) => <td key={i} className="num">{brl(v)}</td>)}</tr>
            ))}
            <tr><td><strong>Total</strong></td>{total.map((v, i) => <td key={i} className="num"><strong>{brl(v)}</strong></td>)}</tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
