import { Donut, RankBars } from "@/components/Charts";
import { brl } from "@/lib/format";
import { custoMensal, custos, custosPorCategoria, mensal } from "@/lib/operacao";

export default function Custos() {
  return (
    <>
      <div className="page-head">
        <div><h1>Custos</h1><p>Tudo o que a empresa paga, convertido para valor mensal.</p></div>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Por mês</div><div className="value">{brl(custoMensal)}</div></div>
        <div className="card kpi"><div className="label">Por ano</div><div className="value">{brl(custoMensal * 12)}</div></div>
        <div className="card kpi"><div className="label">Maior categoria</div><div className="value">{custosPorCategoria[0].nome}</div></div>
        <div className="card kpi"><div className="label">Itens cadastrados</div><div className="value">{custos.length}</div></div>
      </div>

      <div className="grid-2">
        <div className="card"><h3>Peso de cada item no mês</h3><RankBars format={brl} items={[...custos].sort((a, b) => mensal(b) - mensal(a)).map((c) => ({ nome: c.item, valor: mensal(c), cor: custosPorCategoria.find((x) => x.nome === c.categoria)?.cor }))} /></div>
        <div className="card"><h3>Por categoria</h3><Donut parts={custosPorCategoria} /></div>
      </div>

      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Item</th><th>Categoria</th><th>Recorrência</th><th className="num">Valor</th><th className="num">Por mês</th></tr></thead>
          <tbody>
            {custos.map((c) => (
              <tr key={c.item}><td>{c.item}</td><td>{c.categoria}</td><td>{c.recorrencia}</td><td className="num">{brl(c.valor)}</td><td className="num">{brl(mensal(c))}</td></tr>
            ))}
            <tr><td colSpan={4}><strong>Total mensal</strong></td><td className="num"><strong>{brl(custoMensal)}</strong></td></tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
