import { BarChart, Donut } from "@/components/Charts";
import { brl } from "@/lib/format";
import { sistemas } from "@/lib/empresa";

const meses = ["Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const receita = [1200, 1900, 2600, 3400, 4300, 5200];

export default function Visao() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Visão geral</h1>
          <p>Resumo da empresa e dos sistemas.</p>
        </div>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Receita do mês</div><div className="value">{brl(receita[5])}</div><div className="delta">+21% sobre o mês anterior</div></div>
        <div className="card kpi"><div className="label">Custos do mês</div><div className="value">{brl(1840)}</div><div className="delta">Infra, domínios, ferramentas</div></div>
        <div className="card kpi"><div className="label">Resultado</div><div className="value">{brl(receita[5] - 1840)}</div><div className="delta">Antes dos impostos</div></div>
        <div className="card kpi"><div className="label">Assinantes ativos</div><div className="value">64</div><div className="delta">Somando todos os sistemas</div></div>
      </div>

      <div className="grid-2">
        <div className="card"><h3>Receita mensal</h3><BarChart data={receita} labels={meses} /></div>
        <div className="card">
          <h3>Custos por categoria</h3>
          <Donut parts={[
            { nome: "Infraestrutura", valor: 38, cor: "var(--accent)" },
            { nome: "Ferramentas", valor: 27, cor: "var(--warn)" },
            { nome: "Domínios", valor: 15, cor: "var(--text-muted)" },
            { nome: "Outros", valor: 20, cor: "var(--border)" },
          ]} />
        </div>
      </div>

      <div className="card">
        <h3>Status dos sistemas</h3>
        <table className="t">
          <thead><tr><th>Sistema</th><th>Status</th><th className="num">Uptime 30 dias</th></tr></thead>
          <tbody>
            {sistemas.filter((s) => s.status === "no-ar").map((s) => (
              <tr key={s.slug}><td>{s.nome}</td><td><span className="tag">Operacional</span></td><td className="num">99,9%</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
