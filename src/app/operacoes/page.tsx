import Link from "next/link";
import { Donut, LineChart, RankBars } from "@/components/Charts";
import { brl } from "@/lib/format";
import { assinantes, custoHistorico, custoMensal, custosPorCategoria, meses, produtos, receitaTotal } from "@/lib/operacao";

const atual = receitaTotal[receitaTotal.length - 1];
const anterior = receitaTotal[receitaTotal.length - 2];
const crescimento = Math.round(((atual - anterior) / anterior) * 100);
const resultado = atual - custoMensal;

export default function Visao() {
  return (
    <>
      <div className="page-head">
        <div><h1>Visão geral</h1><p>Dezembro, comparado com os meses anteriores.</p></div>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Receita do mês</div><div className="value">{brl(atual)}</div><div className="delta up">+{crescimento}% sobre novembro</div></div>
        <div className="card kpi"><div className="label">Custos do mês</div><div className="value">{brl(custoMensal)}</div><div className="delta">Anuais divididos por 12</div></div>
        <div className="card kpi"><div className="label">Resultado antes de impostos</div><div className="value">{brl(resultado)}</div><div className="delta">Margem de {Math.round((resultado / atual) * 100)}%</div></div>
        <div className="card kpi"><div className="label">Assinantes ativos</div><div className="value">{assinantes}</div><div className="delta">Receita média de {brl(atual / assinantes)}</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Receita e custos</h3>
          <LineChart labels={meses} series={[
            { nome: "Receita", cor: "var(--accent)", data: receitaTotal },
            { nome: "Custos", cor: "var(--warn)", data: custoHistorico },
          ]} />
        </div>
        <div className="card">
          <h3>Custos por categoria</h3>
          <Donut parts={custosPorCategoria} />
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Receita por sistema no mês</h3>
          <RankBars format={brl} items={produtos.map((p) => ({ nome: p.nome, valor: p.receita[p.receita.length - 1] }))} />
        </div>
        <div className="card">
          <h3>Disponibilidade, 30 dias</h3>
          <div className="table-wrap">
            <table className="t"><tbody>
              {produtos.map((p) => (
                <tr key={p.nome}><td>{p.nome}</td><td className="num">{p.uptime.toLocaleString("pt-BR")}%</td><td className="num"><span className={p.uptime >= 99.9 ? "tag" : "tag warn"}>{p.uptime >= 99.9 ? "Normal" : "Atenção"}</span></td></tr>
              ))}
            </tbody></table>
          </div>
          <p style={{ marginTop: 12, fontSize: 14 }}><Link href="/operacoes/sistemas/">Ver todos os sistemas</Link></p>
        </div>
      </div>
    </>
  );
}
