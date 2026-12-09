import { empresa } from "@/lib/empresa";

export default function Empresa() {
  const linhas: [string, string][] = [
    ["Nome fantasia", empresa.nome],
    ["Nome completo", empresa.nomeCompleto],
    ["CNPJ", empresa.cnpj],
    ["Endereço", empresa.endereco],
    ["Domínio", empresa.dominio],
    ["E-mail geral", empresa.email],
    ["E-mail de suporte", empresa.suporte],
  ];
  return (
    <>
      <div className="page-head">
        <div><h1>Dados da empresa</h1><p>Os mesmos dados aparecem no rodapé do site. Origem: src/lib/empresa.ts.</p></div>
      </div>
      <div className="card">
        <table className="t"><tbody>{linhas.map(([k, v]) => <tr key={k}><td style={{ color: "var(--text-muted)", width: "38%" }}>{k}</td><td style={{ overflowWrap: "anywhere" }}>{v}</td></tr>)}</tbody></table>
      </div>
    </>
  );
}
