"use client";

// De onde o dinheiro entrou: produto, gateway e forma, e o que ainda está na conta antiga da Stripe.
import { usePainel } from "@/components/Painel";
import { gateways, metodos, reais } from "@/lib/format";
import { sistemas } from "@/lib/empresa";
import type { Painel, Recorte } from "../../../../server/metricas";

const formas: Record<string, string> = { ...metodos, pix_automatico: "Pix automático" };
const produto = (slug: string) => sistemas.find((s) => s.slug === slug)?.nome ?? slug;
const chave = (r: Recorte) => `${r.sistema}|${r.gateway}|${r.metodo}`;

export default function Gateways({ meses, periodo }: { meses: Painel["historico"]; periodo: string }) {
  const { dados: d } = usePainel();
  const grupos = new Map<string, Recorte>();
  for (const r of meses.flatMap((m) => m.recortes)) {
    const a = grupos.get(chave(r));
    if (!a) grupos.set(chave(r), { ...r });
    else for (const k of ["bruto", "devolvido", "tarifa", "semTarifa", "liquido"] as const) a[k] += r[k];
  }
  const linhas = [...grupos.values()].sort((a, b) => chave(a).localeCompare(chave(b)));

  return (
    <>
      <div className="card table-wrap bloco">
        <h3>Por gateway e forma, {periodo}</h3>
        <table className="t">
          <thead><tr><th>Produto</th><th>Gateway</th><th>Forma</th><th className="num">Bruto</th><th className="num">Devolvido</th><th className="num">Tarifa informada</th><th className="num">Sem tarifa</th><th className="num">Líquido</th></tr></thead>
          <tbody>
            {linhas.map((r) => (
              <tr key={chave(r)}>
                <td>{produto(r.sistema)}</td>
                <td>{gateways[r.gateway] ?? r.gateway}</td>
                <td>{formas[r.metodo] ?? r.metodo}</td>
                <td className="num">{reais(r.bruto)}</td>
                <td className="num">{reais(r.devolvido)}</td>
                <td className="num">{reais(r.tarifa)}</td>
                <td className="num">{r.semTarifa || "-"}</td>
                <td className="num"><strong>{reais(r.liquido)}</strong></td>
              </tr>
            ))}
            {!linhas.length && <tr><td colSpan={8}>Nenhum pagamento no período.</td></tr>}
          </tbody>
        </table>
        <p className="nota-rodape">&quot;Sem tarifa&quot; conta os pagamentos cuja tarifa o gateway não informou: o líquido deles ainda vai diminuir. O MRR soma Stripe e as assinaturas recorrentes da AbacatePay.</p>
      </div>

      {d.recebimentos.map((s) => (
        <div key={s.sistema} className="card table-wrap bloco">
          <h3>{produto(s.sistema)}: últimos {s.days} dias, segundo o sistema</h3>
          <table className="t">
            <thead><tr><th>Gateway</th><th>Forma</th><th className="num">Pagamentos</th><th className="num">Bruto</th><th className="num">Devolvido</th><th className="num">Tarifa confirmada</th><th className="num">Tarifa estimada</th><th className="num">Sem tarifa</th><th className="num">Líquido</th></tr></thead>
            <tbody>
              {s.rows.map((r) => (
                <tr key={`${r.gateway}|${r.kind}`}>
                  <td>{gateways[r.gateway] ?? r.gateway}</td>
                  <td>{formas[r.kind] ?? r.kind}</td>
                  <td className="num">{r.payments}</td>
                  <td className="num">{reais(r.grossCents)}</td>
                  <td className="num">{reais(r.refundedCents)}</td>
                  <td className="num">{reais(r.feeConfirmedCents)}</td>
                  <td className="num">{reais(r.feeEstimatedCents)}</td>
                  <td className="num">{r.unknownFeePayments || "-"}</td>
                  <td className="num"><strong>{reais(r.netCents)}</strong></td>
                </tr>
              ))}
              {!s.rows.length && <tr><td colSpan={9}>Nenhum recebimento no período.</td></tr>}
            </tbody>
          </table>
          <p className="nota-rodape">Cartão ainda a liberar pela AbacatePay: {reais(s.cardToSettleCents)}. Assinaturas na conta antiga da Stripe (CPF): {s.legacy.subscribers}, {reais(s.legacy.monthlyCents)} por mês, {reais(s.legacy.received30Cents)} recebidos em 30 dias.{s.abacate && ` Na AbacatePay: ${s.abacate.recurring.subscribers} recorrentes, ${reais(s.abacate.recurring.monthlyCents)} por mês; ${s.abacate.prepaid.subscribers} com período pago que não renova sozinho, fora do MRR.`}</p>
        </div>
      ))}

      <p style={{ margin: "0 0 18px" }}><a className="btn" href="/api/carteira.csv" download>Baixar pagamentos da Stripe para o contador</a></p>
    </>
  );
}
