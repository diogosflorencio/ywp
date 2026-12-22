"use client";

import Link from "next/link";
import { LineChart, RankBars, Spark, StackedBars } from "@/components/Charts";
import { usePainel } from "@/components/Painel";
import Fonte from "@/components/Fonte";
import { brl, mesCurto, pct, reais } from "@/lib/format";
import { corDe } from "@/lib/cores";

export default function Visao() {
  const { dados: d } = usePainel();
  const ult = d.porMes.slice(-6);
  const labels = ult.map((m) => mesCurto(m.mes));
  const cresc = d.mes.crescimento;
  const comReceita = d.sistemas.filter((s) => s.receita12m > 0);
  const passado = d.porMes[d.porMes.length - 2]!;
  const periodo = `${labels[0]} a ${labels[labels.length - 1]}, mês a mês`;
  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });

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

      {d.custosAConfirmar > 0 && (
        <div className="notice"><Link href="/operacoes/custos/">{d.custosAConfirmar === 1 ? "1 cobrança para confirmar nos custos" : `${d.custosAConfirmar} cobranças para confirmar nos custos`}</Link></div>
      )}

      <div className="kpis">
        <div className="card kpi">
          <div className="label">Recebido no mês, até {hoje}</div>
          <div className="value">{reais(d.mes.receita)}</div>
          <div className="delta">{cresc === null ? "Mês passado: nada recebido" : `Mês passado inteiro: ${reais(passado.receita)} (${cresc >= 0 ? "+" : ""}${pct(cresc)})`}</div>
          <div className="delta">Pagamentos: {d.mes.pagamentos} neste mês, {passado.pagamentos} no passado</div>
          <Spark data={ult.map((m) => m.receita)} /><small className="spark-legenda">{periodo}</small>
        </div>
        <div className="card kpi">
          <div className="label">Sobra estimada no mês</div>
          <div className="value">{reais(d.mes.sobra)}</div>
          <dl className="conta">
            <div><dt>Recebido</dt><dd>{reais(d.mes.receita)}</dd></div>
            <div><dt>Taxas</dt><dd>- {reais(d.mes.taxas)}</dd></div>
            <div><dt>Imposto estimado</dt><dd>- {reais(d.mes.imposto)}</dd></div>
            <div><dt>Custos</dt><dd>- {reais(d.mes.custos)}</dd></div>
          </dl>
          <Spark data={ult.map((m) => m.sobra)} cor="#6fe3b2" /><small className="spark-legenda">{periodo}</small>
        </div>
        <div className="card kpi">
          <div className="label">Receita recorrente (MRR)</div>
          <div className="value">{reais(d.assinaturas.mrr)}</div>
          <div className="delta">{d.assinaturas.ativas} assinantes, ticket de {reais(d.assinaturas.ticket)}</div>
          <div className="delta">{d.assinaturas.mensais} mensais e {d.assinaturas.anuais} anuais</div>
          <div className="delta">{d.assinaturas.atrasadas} em atraso, {d.assinaturas.cancelamentoAgendado} com fim marcado</div>
          <div className="delta">Se nada mudar, {reais(d.assinaturas.mrr * 12)} em um ano</div>
        </div>
        <div className="card kpi">
          <div className="label">Assinaturas novas em 30 dias</div>
          <div className="value">{d.assinaturas.novas30d}</div>
          <div className="delta">{d.assinaturas.canceladas30d} canceladas no mesmo período</div>
          <div className="delta">{d.assinaturas.novosUsuarios30d} contas novas, {d.assinaturas.usuarios} no total</div>
          <Spark data={d.fluxo.slice(-6).map((f) => f.novas)} cor="#5fc9ff" /><small className="spark-legenda">{periodo}</small>
        </div>
      </div>

      <Fonte itens={[
        ["Recebido e taxas", "Pagamentos que o Catallogo e o Agenndo entregam ao painel, cada um do próprio banco. Estornos já descontados."],
        ["Assinaturas e contas", "Resumo que cada sistema envia. Vale o último recebido."],
        ["Custos", "O que você cadastrou em Custos."],
        ["Imposto", "Estimativa: a alíquota de Impostos vezes o recebido. Não é guia paga."],
        ["Atualização", "Os dados ficam salvos no banco do painel e são buscados de novo quando têm mais de 30 minutos, ou em Atualizar agora."],
      ]} />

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
