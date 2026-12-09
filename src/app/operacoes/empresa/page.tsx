import Link from "next/link";
import { empresa, sistemas } from "@/lib/empresa";
import { setores, totalPessoas, trajetoria, valores } from "@/lib/historia";

function Dados({ linhas }: { linhas: [string, React.ReactNode][] }) {
  return <dl className="dados">{linhas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

const fora = (href: string, texto: string) => <a href={href} target="_blank" rel="noopener noreferrer">{texto}</a>;

const cores = [
  { nome: "Noite", hex: "#0E0E11" },
  { nome: "Papel", hex: "#F6F4EF" },
  { nome: "Roxo", hex: "#5B34C4" },
  { nome: "Mata", hex: "#0E3B32" },
  { nome: "Sol", hex: "#FFCF6B" },
  { nome: "Coral", hex: "#FF7A8A" },
];

export default function Empresa() {
  return (
    <>
      <div className="page-head">
        <div><h1>A empresa</h1><p>Identidade, contatos, produtos, equipe e ferramentas em um só lugar.</p></div>
      </div>

      <div className="capa-empresa">
        <div>
          <h2>{empresa.nomeCompleto}</h2>
          <p>{empresa.descricao}</p>
        </div>
        <div className="capa-numeros">
          <div><b>2015</b><span>primeira ideia</span></div>
          <div><b>{sistemas.length}</b><span>sistemas</span></div>
          <div><b>{totalPessoas}</b><span>pessoas</span></div>
        </div>
      </div>

      <div className="ficha-empresa">
        <div className="card">
          <h3>Identificação</h3>
          <Dados linhas={[
            ["Nome", empresa.nomeCompleto],
            ["Sigla", empresa.nome],
            ["Fundador", "Diogo Florencio"],
            ["Atividade", "Desenvolvimento e operação de software"],
            ["CNPJ", empresa.cnpj],
            ["Endereço", empresa.endereco],
          ]} />
        </div>
        <div className="card">
          <h3>Contatos e redes</h3>
          <Dados linhas={[
            ["Geral", empresa.email],
            ["Suporte", empresa.suporte],
            ["Domínio", empresa.dominio],
            ["Instagram", fora("https://www.instagram.com/ywpoficial", "@ywpoficial")],
            ["Facebook", fora("https://www.facebook.com/ywpoficial", "ywpoficial")],
            ["YouTube", fora("https://www.youtube.com/@ywpoficial", "@ywpoficial")],
            ["LinkedIn", fora("https://www.linkedin.com/company/ywpoficial", "ywpoficial")],
          ]} />
        </div>
      </div>

      <div className="card table-wrap" style={{ marginBottom: 14 }}>
        <h3>Portfólio</h3>
        <table className="t">
          <thead><tr><th>Produto</th><th>Área</th><th>Endereço</th><th>Tecnologia</th></tr></thead>
          <tbody>
            {sistemas.map((s) => (
              <tr key={s.slug}>
                <td><Link href={`/sistemas/${s.slug}/`}><strong>{s.nome}</strong></Link></td>
                <td>{s.categoria}</td>
                <td>{s.site ? fora(s.site, s.site.replace(/^https?:\/\/(www\.)?/, "")) : "-"}</td>
                <td>{s.stack.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card table-wrap" style={{ marginBottom: 14 }}>
        <h3>Setores</h3>
        <table className="t">
          <thead><tr><th>Setor</th><th className="num">Pessoas</th><th>Responsabilidades</th></tr></thead>
          <tbody>
            {setores.map((s) => (
              <tr key={s.nome}>
                <td><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: s.cor, marginRight: 8 }} />{s.nome}</td>
                <td className="num">{s.pessoas}</td>
                <td>{s.faz.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ficha-empresa">
        <div className="card">
          <h3>Ferramentas e fornecedores</h3>
          <Dados linhas={[
            ["Hospedagem", "Cloudflare (Pages e Workers)"],
            ["Banco de dados", "Cloudflare D1 e Supabase"],
            ["Arquivos", "Cloudflare R2"],
            ["Login", "Firebase"],
            ["Pagamentos", "Stripe e Mercado Pago"],
            ["Código", "GitHub, com publicação automática"],
          ]} />
        </div>
        <div className="card">
          <h3>Marca</h3>
          <div className="amostras">
            {cores.map((c) => <div key={c.hex}><i style={{ background: c.hex }} />{c.nome}<br />{c.hex}</div>)}
          </div>
          <div style={{ marginTop: 16 }}>
            <Dados linhas={[
              ["Títulos", "Unbounded"],
              ["Texto", "Sora"],
              ["Assinatura", "Equipe <produto> - YWP"],
            ]} />
          </div>
        </div>
      </div>

      <div className="ficha-empresa">
        <div className="card">
          <h3>Trajetória</h3>
          <ol className="passos">{trajetoria.map((t) => <li key={t.ano}><b>{t.ano}</b><div>{t.titulo}<span>{t.texto}</span></div></li>)}</ol>
        </div>
        <div className="card">
          <h3>Valores</h3>
          <Dados linhas={valores.map((v) => [v.titulo, v.texto])} />
        </div>
      </div>
    </>
  );
}
