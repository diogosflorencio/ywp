"use client";

import { Donut, LineChart } from "@/components/Charts";
import { usePainel } from "@/components/Painel";
import { mesCurto, pct, reais } from "@/lib/format";

export default function Assinaturas() {
  const { dados: d } = usePainel();
  const a = d.assinaturas;
  const com = d.sistemas.filter((s) => s.conectado);

  return (
    <>
      <div className="page-head">
        <div><h1>Assinaturas</h1><p>Quem assina, com que frequência paga, quem entra e quem sai.</p></div>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Ativas</div><div className="value">{a.ativas}</div><div className="delta">{a.atrasadas} em atraso, {a.cancelamentoAgendado} com fim marcado</div></div>
        <div className="card kpi"><div className="label">Cancelamento em 30 dias</div><div className="value">{pct(a.churn, 1)}</div><div className="delta">{a.canceladas30d} de {a.ativas + a.canceladas30d}</div></div>
        <div className="card kpi"><div className="label">Quanto um cliente rende</div><div className="value">{a.valorPorCliente === null ? "-" : reais(a.valorPorCliente)}</div><div className="delta">{a.valorPorCliente === null ? "Precisa de algum cancelamento para estimar" : "Gastar mais que isso para trazer um não compensa"}</div></div>
        <div className="card kpi"><div className="label">Contas que viram assinantes</div><div className="value">{pct(a.conversao, 1)}</div><div className="delta">{a.usuarios} contas, {a.novosUsuarios30d} novas em 30 dias</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Entradas e saídas por mês</h3>
          <LineChart labels={d.fluxo.map((f) => mesCurto(f.mes))} series={[
            { nome: "Novas", cor: "#6fe3b2", data: d.fluxo.map((f) => f.novas) },
            { nome: "Canceladas", cor: "#ff7a8a", data: d.fluxo.map((f) => f.canceladas) },
          ]} unidade="" />
        </div>
        <div className="card">
          <h3>Frequência de pagamento</h3>
          <Donut centro="assinaturas" unidade="" parts={[
            { nome: "Mensal", valor: a.mensais, cor: "#b49cff" },
            { nome: "Anual", valor: a.anuais, cor: "#ffb454" },
          ]} />
        </div>
      </div>

      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Sistema</th><th className="num">Contas</th><th className="num">Novas em 30 dias</th><th className="num">Assinantes</th><th className="num">Conversão</th><th className="num">MRR</th><th className="num">Canceladas em 30 dias</th></tr></thead>
          <tbody>
            {com.map((s) => (
              <tr key={s.slug}>
                <td><strong>{s.nome}</strong></td>
                <td className="num">{s.usuarios}</td>
                <td className="num">{s.novosUsuarios30d}</td>
                <td className="num">{s.assinantes}</td>
                <td className="num">{pct(s.usuarios ? s.assinantes / s.usuarios : 0, 1)}</td>
                <td className="num">{reais(s.mrr)}</td>
                <td className="num">{s.canceladas30d}</td>
              </tr>
            ))}
            {!com.length && <tr><td colSpan={7}>Nenhum sistema enviou dados ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
