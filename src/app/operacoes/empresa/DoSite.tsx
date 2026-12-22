"use client";
import Link from "next/link";
import { setores } from "@/lib/historia";
import { REDES, totalDePessoas, type Rede } from "@/lib/site";
import { useSite } from "@/lib/useSite";

export function TotalPessoas() {
  return <b>{totalDePessoas(useSite().pessoas)}</b>;
}

export function Redes() {
  const { redes } = useSite();
  return (
    <>
      <dl className="dados">
        {(Object.entries(redes) as [Rede, string][]).map(([r, url]) => (
          <div key={r}><dt>{REDES[r]}</dt><dd><a href={url} target="_blank" rel="noopener noreferrer">{url.replace(/^https:\/\/(www\.)?/, "")}</a></dd></div>
        ))}
      </dl>
      <p className="nota-rodape"><Link href="/operacoes/site/">Cadastrar ou trocar redes</Link></p>
    </>
  );
}

export function TabelaSetores() {
  const { pessoas } = useSite();
  return (
    <table className="t">
      <thead><tr><th>Setor</th><th className="num">Pessoas</th><th>Responsabilidades</th></tr></thead>
      <tbody>
        {setores.map((s) => (
          <tr key={s.nome}>
            <td><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: s.cor, marginRight: 8 }} />{s.nome}</td>
            <td className="num">{pessoas[s.nome]}</td>
            <td>{s.faz.join(", ")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
