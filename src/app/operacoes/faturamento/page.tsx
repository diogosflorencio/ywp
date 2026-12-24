"use client";

import { useState } from "react";
import { Donut, StackedBars } from "@/components/Charts";
import { usePainel } from "@/components/Painel";
import Fonte from "@/components/Fonte";
import { gateways, mesCurto, metodos, reais } from "@/lib/format";
import { corDe } from "@/lib/cores";
import Gateways from "./Gateways";

const CORES = ["#b49cff", "#6fe3b2", "#ffb454", "#5fc9ff"];

export default function Faturamento() {
  const { dados: d } = usePainel();
  const [ano, setAno] = useState("");
  const anos = [...new Set(d.historico.map((m) => m.mes.slice(0, 4)))].reverse();
  const meses = ano ? d.historico.filter((m) => m.mes.startsWith(ano)) : d.porMes;
  const periodo = ano || "12 meses";
  const porMetodo: Record<string, number> = {};
  for (const m of meses) for (const [k, v] of Object.entries(m.porMetodo)) porMetodo[k] = (porMetodo[k] ?? 0) + v;
  const total = meses.reduce((a, m) => a + m.receita, 0);
  const taxas = meses.reduce((a, m) => a + m.taxas, 0);
  const vendas = meses.reduce((a, m) => a + m.pagamentos, 0);
  const com = d.sistemas.filter((s) => s.receita12m > 0);

  return (
    <>
      <div className="page-head">
        <div><h1>Faturamento</h1><p>O que foi recebido, já sem os estornos.</p></div>
        <label className="filtro">Período
          <select className="input" value={ano} onChange={(e) => setAno(e.target.value)}>
            <option value="">Últimos 12 meses</option>
            {anos.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Recebido em {periodo}</div><div className="value">{reais(total)}</div></div>
        <div className="card kpi"><div className="label">Pagamentos</div><div className="value">{vendas}</div><div className="delta">Média de {reais(vendas ? total / vendas : 0)}</div></div>
        <div className="card kpi"><div className="label">Taxas do meio de pagamento</div><div className="value">{reais(taxas)}</div><div className="delta">{total ? `${((taxas / total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% do recebido` : "Sem vendas ainda"}</div></div>
        <div className="card kpi"><div className="label">Projeção dos próximos 12 meses</div><div className="value">{reais(d.previsao.reduce((a, p) => a + p.receita, 0))}</div></div>
      </div>

      <Fonte itens={[
        ["Pagamentos", "Cada linha vem do Catallogo ou do Agenndo, do banco de cada um: cartão, Pix e lançamento manual."],
        ["Taxas", "O que o meio de pagamento desconta de cada venda, como informado pelo sistema. Lançamento manual não tem taxa."],
        ["Imposto estimado", `${d.impostos.aliquota.toLocaleString("pt-BR")}% sobre o recebido, inclusive nos meses passados. Não quer dizer que foi pago. A alíquota muda em Impostos.`],
        ["Custos", "Os que você cadastrou, no mês em que valem."],
      ]} />

      <div className="grid-2">
        <div className="card"><h3>Por mês e por sistema</h3><StackedBars labels={meses.map((m) => mesCurto(m.mes))} series={com.map((s) => ({ nome: s.nome, cor: corDe(s.slug), data: meses.map((m) => (m.porSistema[s.slug] ?? 0) / 100) }))} /></div>
        <div className="card"><h3>Como pagaram</h3><Donut centro={`em ${periodo}`} parts={Object.entries(porMetodo).map(([k, v], i) => ({ nome: metodos[k] ?? k, valor: v / 100, cor: CORES[i % CORES.length]! }))} /></div>
      </div>

      <Gateways meses={meses} periodo={periodo} />

      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Mês</th>{com.map((s) => <th key={s.slug} className="num">{s.nome}</th>)}<th className="num">Total</th><th className="num">Taxas</th><th className="num">Imposto estimado</th><th className="num">Custos</th><th className="num">Sobra</th></tr></thead>
          <tbody>
            {[...meses].reverse().map((m) => (
              <tr key={m.mes}>
                <td>{mesCurto(m.mes)}</td>
                {com.map((s) => <td key={s.slug} className="num">{reais(m.porSistema[s.slug] ?? 0)}</td>)}
                <td className="num"><strong>{reais(m.receita)}</strong></td>
                <td className="num">{reais(m.taxas)}</td>
                <td className="num">{reais(m.imposto)}</td>
                <td className="num">{reais(m.custos)}</td>
                <td className="num"><strong>{reais(m.sobra)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
