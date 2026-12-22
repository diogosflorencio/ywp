"use client";

import Link from "next/link";
import { usePainel } from "@/components/Painel";
import { diaHora, reais } from "@/lib/format";

export default function Sistemas() {
  const { dados: d } = usePainel();
  const situacao = (slug: string) => {
    const s = d.sincronizacoes.find((x) => x.sistema === slug);
    if (!d.conectados.includes(slug)) return <span style={{ color: "var(--text-muted)" }}>Não conectado</span>;
    if (!s) return <span className="tag warn">Sem dados ainda</span>;
    return s.erro ? <span className="tag warn">Falhou</span> : <span className="tag">{diaHora(s.quando)}</span>;
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Sistemas</h1><p>Contas, assinantes e receita de cada produto.</p></div>
      </div>
      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Sistema</th><th>Categoria</th><th className="num">Contas</th><th className="num">Assinantes</th><th className="num">MRR</th><th className="num">Recebido no mês</th><th className="num">Em 12 meses</th><th>Última atualização</th><th>Página</th></tr></thead>
          <tbody>
            {d.sistemas.map((s) => (
              <tr key={s.slug}>
                <td><strong>{s.nome}</strong></td>
                <td>{s.categoria}</td>
                <td className="num">{s.conectado ? s.usuarios : "-"}</td>
                <td className="num">{s.conectado ? s.assinantes : "-"}</td>
                <td className="num">{s.conectado ? reais(s.mrr) : "-"}</td>
                <td className="num">{s.conectado ? reais(s.receitaMes) : "-"}</td>
                <td className="num">{s.conectado ? reais(s.receita12m) : "-"}</td>
                <td>{situacao(s.slug)}</td>
                <td><Link href={`/sistemas/${s.slug}/`}>Abrir</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
