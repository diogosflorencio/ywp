"use client";

import Link from "next/link";
import { LineChart, RankBars, Spark, StackedBars } from "@/components/Charts";
import { usePainel } from "@/components/Painel";
import { brl, mesCurto, pct, reais } from "@/lib/format";
import { corDe } from "@/lib/cores";

export default function Visao() {
  const { dados: d } = usePainel();
  const ult = d.porMes.slice(-6);
  const labels = ult.map((m) => mesCurto(m.mes));
  const cresc = d.mes.crescimento;
  const comReceita = d.sistemas.filter((s) => s.receita12m > 0);

  return (
    <>
      <div className="page-head">
        <div><h1>Visão geral</h1><p>O mês até agora, o que se repete todo mês e para onde está indo.</p></div>
      </div>

      {d.notasPendentes > 0 && (
        <div className="notice">
          <Link href="/operacoes/notas/">
            {d.notasPendentes === 1 ? "1 nota fiscal esperando sua confirmação" : `${d.notasPendentes} notas fiscais esperando sua confirmação`}
          </Link>
        </div>
      )}

      <div className="kpis">
        <div className="card kpi"><div className="label">Recebido no mês</div><div className="value">{reais(d.mes.receita)}</div><div className="delta">{cresc === null ? "Sem mês anterior para comparar" : `${cresc >= 0 ? "+" : ""}${pct(cresc)} sobre o mês passado`}</div><Spark data={ult.map((m) => m.receita)} /></div>
        <div className="card kpi"><div className="label">Sobra estimada no mês</div><div className="value">{reais(d.mes.sobra)}</div><div className="delta">Depois de taxas, imposto e custos</div><Spark data={ult.map((m) => m.sobra)} cor="#6fe3b2" /></div>
        <div className="card kpi"><div className="label">Receita recorrente (MRR)</div><div className="value">{reais(d.assinaturas.mrr)}</div><div className="delta">{d.assinaturas.ativas} assinantes, ticket de {reais(d.assinaturas.ticket)}</div></div>
        <div className="card kpi"><div className="label">Novas em 30 dias</div><div className="value">{d.assinaturas.novas30d}</div><div className="delta">{d.assinaturas.canceladas30d} canceladas no mesmo período</div><Spark data={d.fluxo.slice(-6).map((f) => f.novas)} cor="#5fc9ff" /></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Receita, custos e sobra</h3>
          <LineChart labels={labels} series={[
            { nome: "Receita", cor: "#b49cff", data: ult.map((m) => m.receita / 100) },
            { nome: "Custos e imposto", cor: "#ffb454", data: ult.map((m) => (m.custos + m.imposto + m.taxas) / 100) },
          ]} />
        </div>
        <div className="card">
          <h3>Receita por sistema no mês</h3>
          <RankBars format={brl} items={(comReceita.length ? comReceita : d.sistemas.filter((s) => s.conectado)).map((s) => ({ nome: s.nome, valor: s.receitaMes / 100, cor: corDe(s.slug) }))} />
          <p style={{ marginTop: 12, fontSize: 14 }}><Link href="/operacoes/sistemas/">Ver todos os sistemas</Link></p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>De onde vem a receita</h3>
          <StackedBars labels={labels} series={comReceita.map((s) => ({ nome: s.nome, cor: corDe(s.slug), data: ult.map((m) => (m.porSistema[s.slug] ?? 0) / 100) }))} />
        </div>
        <div className="card">
          <h3>Previsão, se o ritmo continuar</h3>
          <table className="t">
            <thead><tr><th>Mês</th><th className="num">Assinantes</th><th className="num">Receita</th><th className="num">Sobra</th></tr></thead>
            <tbody>
              {[0, 2, 5, 11].map((i) => d.previsao[i]!).map((p) => (
                <tr key={p.mes}><td>{mesCurto(p.mes)}</td><td className="num">{p.assinantes}</td><td className="num">{reais(p.receita)}</td><td className="num">{reais(p.sobra)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="nota-rodape">Usa o saldo médio de assinaturas dos três últimos meses fechados.</p>
        </div>
      </div>
    </>
  );
}
