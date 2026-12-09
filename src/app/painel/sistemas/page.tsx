import { sistemas, statusLabel } from "@/lib/empresa";

export default function Sistemas() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Sistemas</h1>
          <p>Estado de cada produto. Os detalhes de clientes ficam no painel operacional de cada sistema.</p>
        </div>
      </div>
      <div className="card">
        <table className="t">
          <thead><tr><th>Sistema</th><th>Status</th><th className="num">Assinantes</th><th className="num">Receita mensal</th><th>Endpoint de saúde</th></tr></thead>
          <tbody>
            {sistemas.map((s) => (
              <tr key={s.slug}>
                <td>{s.nome}</td>
                <td><span className={s.status === "no-ar" ? "tag" : "tag warn"}>{statusLabel[s.status]}</span></td>
                <td className="num">-</td>
                <td className="num">-</td>
                <td style={{ fontFamily: "var(--mono)", fontSize: 13 }}>/api/health (a ligar)</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
