import { BarChart, RankBars } from "@/components/Charts";
import { brl } from "@/lib/format";
import { meses, produtos, receitaTotal } from "@/lib/operacao";

const soma = (d: number[]) => d.reduce((a, b) => a + b, 0);
const acumulado = soma(receitaTotal);
const atual = receitaTotal[receitaTotal.length - 1];

export default function Faturamento() {
  return (
    <>
      <div className="page-head">
        <div><h1>Faturamento</h1><p>Receita por sistema, de julho a dezembro.</p></div>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Mês atual</div><div className="value">{brl(atual)}</div></div>
        <div className="card kpi"><div className="label">Acumulado em 6 meses</div><div className="value">{brl(acumulado)}</div></div>
        <div className="card kpi"><div className="label">Média mensal</div><div className="value">{brl(acumulado / meses.length)}</div></div>
        <div className="card kpi"><div className="label">Projeção anual no ritmo atual</div><div className="value">{brl(atual * 12)}</div></div>
      </div>

      <div className="grid-2">
        <div className="card"><h3>Receita total por mês</h3><BarChart data={receitaTotal} labels={meses} /></div>
        <div className="card"><h3>Acumulado por sistema</h3><RankBars format={brl} items={produtos.map((p) => ({ nome: p.nome, valor: soma(p.receita) }))} /></div>
      </div>

      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Sistema</th>{meses.map((m) => <th key={m} className="num">{m}</th>)}</tr></thead>
          <tbody>
            {produtos.map((p) => (
              <tr key={p.nome}><td>{p.nome}</td>{p.receita.map((v, i) => <td key={i} className="num">{v ? brl(v) : "-"}</td>)}</tr>
            ))}
            <tr><td><strong>Total</strong></td>{receitaTotal.map((v, i) => <td key={i} className="num"><strong>{brl(v)}</strong></td>)}</tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
