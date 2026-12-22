"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Editavel from "@/components/Editavel";
import { api } from "@/lib/api";
import { empresa, sistemas } from "@/lib/empresa";
import { fichaPadrao } from "@/lib/ficha";
import { setores, trajetoria, valores } from "@/lib/historia";
import { REDES, textoDe, textosPadrao, totalDePessoas, type Numero, type Rede, type Site } from "@/lib/site";

const cores = [
  { nome: "Noite", hex: "#0E0E11" },
  { nome: "Papel", hex: "#F6F4EF" },
  { nome: "Roxo", hex: "#5B34C4" },
  { nome: "Mata", hex: "#0E3B32" },
  { nome: "Sol", hex: "#FFCF6B" },
  { nome: "Coral", hex: "#FF7A8A" },
];

const fora = (href: string, texto: string) => <a href={href} target="_blank" rel="noopener noreferrer">{texto}</a>;
const Dados = ({ linhas }: { linhas: [string, React.ReactNode][] }) => <dl className="dados">{linhas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
const NoSite = () => <span className="no-site">no site</span>;

export default function Empresa() {
  const [site, setSite] = useState<Site | null>(null);
  const [ficha, setFicha] = useState<Record<string, string>>(fichaPadrao);
  const [erro, setErro] = useState("");

  useEffect(() => {
    // o "t" evita ler a cópia guardada da rota pública logo depois de salvar
    Promise.all([api<Site>(`site?t=${Date.now()}`), api<Record<string, string>>("empresa")])
      .then(([s, f]) => {
        setSite(s);
        setFicha(f);
      })
      .catch((e) => setErro(e.message));
  }, []);
  if (!site) return <p role="status">{erro || "Carregando..."}</p>;

  const salvarSite = async (novo: Site) => setSite(await api<Site>("site", { method: "POST", body: novo }));
  const texto = (chave: string, rotulo: string, longo?: boolean) => (
    <Editavel valor={textoDe(site, chave)} rotulo={rotulo} longo={longo} salvar={(v) => salvarSite({ ...site, textos: { ...site.textos, [chave]: v || textosPadrao[chave]! } })} />
  );
  const interno = (chave: string, rotulo: string, longo?: boolean) => (
    <Editavel valor={ficha[chave]!} rotulo={rotulo} longo={longo} salvar={async (v) => setFicha(await api<Record<string, string>>("empresa", { method: "POST", body: { ...ficha, [chave]: v } }))} />
  );
  const numero = (i: number, campo: keyof Numero, v: string) =>
    salvarSite({ ...site, numeros: site.numeros.map((n, j) => (j === i ? { ...n, [campo]: campo === "valor" ? Number(v) : v } : n)) });
  const total = totalDePessoas(site.pessoas);

  return (
    <>
      <div className="page-head">
        <div><h1>A empresa</h1><p>Clique no lápis para editar. O que leva o selo <NoSite /> aparece para quem visita o site, em até 1 minuto.</p></div>
        <a className="btn" href="/" target="_blank" rel="noopener noreferrer">Ver o site</a>
      </div>

      <div className="capa-empresa">
        <div>
          <h2>{empresa.nomeCompleto}</h2>
          <p>{interno("descricao", "descrição", true)}</p>
        </div>
        <div className="capa-numeros">
          <div><b>2015</b><span>primeira ideia</span></div>
          <div><b>{sistemas.length}</b><span>sistemas</span></div>
          <div><b>{total}</b><span>pessoas</span></div>
        </div>
      </div>

      <div className="ficha-empresa">
        <div className="card">
          <h3>Identificação</h3>
          <Dados linhas={[
            ["Nome", empresa.nomeCompleto],
            ["Sigla", empresa.nome],
            ["Fundador", interno("fundador", "fundador")],
            ["Atividade", interno("atividade", "atividade")],
            ["CNPJ", empresa.cnpj],
            ["Endereço", <>{texto("endereco", "endereço")} <NoSite /></>],
          ]} />
        </div>
        <div className="card">
          <h3>Contatos e redes</h3>
          <Dados linhas={[
            ["Geral", <>{texto("email", "e-mail geral")} <NoSite /></>],
            ["Suporte", <>{texto("suporte", "e-mail de suporte")} <NoSite /></>],
            ["Domínio", interno("dominio", "domínio")],
            ...(Object.keys(REDES) as Rede[]).map((r): [string, React.ReactNode] => [
              REDES[r],
              <Editavel key={r} valor={site.redes[r] ?? ""} rotulo={REDES[r]} salvar={async (v) => {
                if (v && !v.startsWith("https://")) throw new Error("O endereço precisa começar com https://");
                await salvarSite({ ...site, redes: { ...site.redes, [r]: v } });
              }}>
                {site.redes[r] ? fora(site.redes[r]!, site.redes[r]!.replace(/^https:\/\/(www\.)?/, "")) : <em>não cadastrada</em>}
              </Editavel>,
            ]),
          ]} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <h3>Números da página inicial <NoSite /></h3>
        <div className="numeros-editar">
          {site.numeros.map((n, i) => (
            <div key={i}>
              <strong>{i === 1 ? total : <Editavel valor={String(n.valor)} numero rotulo={`número de ${n.titulo}`} salvar={(v) => numero(i, "valor", v)} />}{n.sufixo}</strong>
              <span><Editavel valor={n.titulo} rotulo="título" salvar={(v) => numero(i, "titulo", v)} /></span>
              <small><Editavel valor={n.descricao} rotulo="descrição" salvar={(v) => numero(i, "descricao", v)} /></small>
            </div>
          ))}
        </div>
      </div>

      <div className="card table-wrap" style={{ marginBottom: 14 }}>
        <h3>Setores <NoSite /></h3>
        <table className="t">
          <thead><tr><th>Setor</th><th className="num">Pessoas</th><th>Responsabilidades</th></tr></thead>
          <tbody>
            {setores.map((s) => (
              <tr key={s.nome}>
                <td><i className="ponto" style={{ background: s.cor }} />{s.nome}</td>
                <td className="num"><Editavel valor={String(site.pessoas[s.nome])} numero rotulo={`pessoas em ${s.nome}`} salvar={(v) => salvarSite({ ...site, pessoas: { ...site.pessoas, [s.nome]: Number(v) } })} /></td>
                <td>{texto(`faz.${s.nome}`, `responsabilidades de ${s.nome}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ficha-empresa">
        <div className="card">
          <h3>Trajetória <NoSite /></h3>
          <ol className="passos">
            {trajetoria.map((t, i) => (
              <li key={t.ano}><b>{t.ano}</b><div>{texto(`trajetoria.${i}.titulo`, `título de ${t.ano}`)}<span>{texto(`trajetoria.${i}.texto`, `texto de ${t.ano}`, true)}</span></div></li>
            ))}
          </ol>
        </div>
        <div className="card">
          <h3>Valores <NoSite /></h3>
          <Dados linhas={valores.map((v, i) => [textoDe(site, `valores.${i}.titulo`) || v.titulo, texto(`valores.${i}.texto`, v.titulo, true)])} />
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

      <div className="ficha-empresa">
        <div className="card">
          <h3>Ferramentas e fornecedores</h3>
          <Dados linhas={[
            ["Hospedagem", interno("hospedagem", "hospedagem")],
            ["Banco de dados", interno("banco", "banco de dados")],
            ["Arquivos", interno("arquivos", "arquivos")],
            ["Login", interno("login", "login")],
            ["Pagamentos", interno("pagamentos", "pagamentos")],
            ["Código", interno("codigo", "código")],
          ]} />
        </div>
        <div className="card">
          <h3>Marca</h3>
          <div className="amostras">
            {cores.map((c) => <div key={c.hex}><i style={{ background: c.hex }} />{c.nome}<br />{c.hex}</div>)}
          </div>
          <div style={{ marginTop: 16 }}>
            <Dados linhas={[["Títulos", interno("titulos", "fonte dos títulos")], ["Texto", interno("texto", "fonte do texto")], ["Assinatura", interno("assinatura", "assinatura")]]} />
          </div>
        </div>
      </div>
    </>
  );
}
