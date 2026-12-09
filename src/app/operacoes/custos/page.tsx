import { brl } from "@/lib/format";

const custos = [
  { item: "Cloudflare (Pages, Workers, D1)", categoria: "Infraestrutura", recorrencia: "Mensal", valor: 0 },
  { item: "Domínio yourwebplace.com.br", categoria: "Domínios", recorrencia: "Anual", valor: 40 },
  { item: "E-mail transacional", categoria: "Ferramentas", recorrencia: "Mensal", valor: 0 },
  { item: "Contabilidade", categoria: "Outros", recorrencia: "Mensal", valor: 0 },
];

export default function Custos() {
  const total = custos.reduce((a, c) => a + c.valor, 0);
  return (
    <>
      <div className="page-head">
        <div><h1>Custos</h1><p>Todos os custos da empresa, por item. Valores de exemplo, edite em src/app/operacoes/custos.</p></div>
      </div>
      <div className="card">
        <table className="t">
          <thead><tr><th>Item</th><th>Categoria</th><th>Recorrência</th><th className="num">Valor</th></tr></thead>
          <tbody>
            {custos.map((c) => (
              <tr key={c.item}><td>{c.item}</td><td>{c.categoria}</td><td>{c.recorrencia}</td><td className="num">{brl(c.valor)}</td></tr>
            ))}
            <tr><td colSpan={3}><strong>Total listado</strong></td><td className="num"><strong>{brl(total)}</strong></td></tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
