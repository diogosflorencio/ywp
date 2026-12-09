import Link from "next/link";
import { brl } from "@/lib/format";
import { sistemas } from "@/lib/empresa";
import { produtos } from "@/lib/operacao";

export default function Sistemas() {
  return (
    <>
      <div className="page-head">
        <div><h1>Sistemas</h1><p>Assinantes, receita e disponibilidade de cada produto.</p></div>
      </div>
      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Sistema</th><th>Categoria</th><th className="num">Assinantes</th><th className="num">Receita no mês</th><th className="num">Disponibilidade</th><th>Página</th></tr></thead>
          <tbody>
            {sistemas.map((s) => {
              const p = produtos.find((x) => x.nome === s.nome);
              return (
                <tr key={s.slug}>
                  <td><strong>{s.nome}</strong></td>
                  <td>{s.categoria}</td>
                  <td className="num">{p?.assinantes ?? "-"}</td>
                  <td className="num">{p ? brl(p.receita[p.receita.length - 1]) : "-"}</td>
                  <td className="num">{p ? `${p.uptime.toLocaleString("pt-BR")}%` : "-"}</td>
                  <td><Link href={`/sistemas/${s.slug}/`}>Abrir</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
