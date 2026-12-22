"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { setores } from "@/lib/historia";
import { REDES, totalDePessoas, type Numero, type Rede, type Site } from "@/lib/site";

export default function PaginaInicial() {
  const [site, setSite] = useState<Site | null>(null);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    api<Site>("site").then(setSite).catch((e) => setAviso(e.message));
  }, []);
  if (!site) return <p role="status">{aviso || "Carregando..."}</p>;

  const numero = (i: number, k: keyof Numero, v: string) =>
    setSite({ ...site, numeros: site.numeros.map((n, j) => (j === i ? { ...n, [k]: k === "valor" ? Number(v) : v } : n)) });

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setAviso("Salvando...");
    try {
      setSite(await api<Site>("site", { method: "POST", body: site }));
      setAviso("Salvo. A página inicial mostra em até 1 minuto.");
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Não deu certo.");
    }
  }

  return (
    <form onSubmit={salvar}>
      <div className="page-head">
        <div><h1>Página inicial</h1><p>Os números, a equipe e as redes que aparecem para quem visita o site.</p></div>
        <a className="btn" href="/" target="_blank" rel="noopener noreferrer">Ver o site</a>
      </div>

      <div className="card form-custo">
        <h3>Números em destaque</h3>
        {site.numeros.map((n, i) => (
          <div key={i} className="linha-numero">
            <div className="field"><label htmlFor={`v${i}`}>Número</label><input id={`v${i}`} className="input" type="number" min={0} value={i === 1 ? totalDePessoas(site.pessoas) : n.valor} disabled={i === 1} onChange={(e) => numero(i, "valor", e.target.value)} /></div>
            <div className="field"><label htmlFor={`s${i}`}>Sufixo</label><input id={`s${i}`} className="input" maxLength={4} value={n.sufixo} onChange={(e) => numero(i, "sufixo", e.target.value)} /></div>
            <div className="field"><label htmlFor={`t${i}`}>Título</label><input id={`t${i}`} className="input" maxLength={60} value={n.titulo} onChange={(e) => numero(i, "titulo", e.target.value)} /></div>
            <div className="field"><label htmlFor={`d${i}`}>Descrição</label><input id={`d${i}`} className="input" maxLength={100} value={n.descricao} onChange={(e) => numero(i, "descricao", e.target.value)} /></div>
          </div>
        ))}
        <p className="nota-rodape">O segundo número é a soma da equipe. Em uma descrição, {"{setores}"} e {"{pessoas}"} viram os totais.</p>
      </div>

      <div className="card form-custo">
        <h3>Pessoas por setor</h3>
        <div className="campos">
          {setores.map((s) => (
            <div key={s.nome} className="field"><label htmlFor={s.nome}>{s.nome}</label><input id={s.nome} className="input" type="number" min={0} value={site.pessoas[s.nome]} onChange={(e) => setSite({ ...site, pessoas: { ...site.pessoas, [s.nome]: Number(e.target.value) } })} /></div>
          ))}
        </div>
      </div>

      <div className="card form-custo">
        <h3>Redes sociais</h3>
        <div className="campos">
          {(Object.keys(REDES) as Rede[]).map((r) => (
            <div key={r} className="field"><label htmlFor={r}>{REDES[r]}</label><input id={r} className="input" type="url" placeholder="https://..." value={site.redes[r] ?? ""} onChange={(e) => setSite({ ...site, redes: { ...site.redes, [r]: e.target.value } })} /></div>
          ))}
        </div>
        <p className="nota-rodape">Só aparece no rodapé o que tiver endereço começando com https.</p>
      </div>

      {aviso && <p role="status" style={{ marginBottom: 10 }}>{aviso}</p>}
      <button className="btn btn-primary" type="submit">Salvar</button>
    </form>
  );
}
