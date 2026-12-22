"use client";
// Os números da página inicial. O que for salvo no painel aparece aqui.
import CountUp from "./CountUp";
import Reveal from "./Reveal";
import { setores } from "@/lib/historia";
import { totalDePessoas } from "@/lib/site";
import { useSite } from "@/lib/useSite";

export default function Mosaico() {
  const site = useSite();
  const total = totalDePessoas(site.pessoas);
  const maior = Math.max(1, ...Object.values(site.pessoas));
  const texto = (t: string) => t.replace("{pessoas}", String(total)).replace("{setores}", String(setores.length));
  return (
    <div className="mosaico">
      {site.numeros.map((n, i) => (
        <Reveal key={i} delay={(i % 4) * 70} className={`peca peca-${i + 1}`}>
          {/* a segunda peça é sempre a soma dos setores */}
          <strong><CountUp to={i === 1 ? total : n.valor} suffix={n.sufixo} /></strong>
          <span>{n.titulo}</span>
          <small>{texto(n.descricao)}</small>
        </Reveal>
      ))}
      <Reveal delay={210} className="peca peca-8">
        <span>Pessoas por setor</span>
        <ul className="barras">
          {[...setores].sort((a, b) => site.pessoas[b.nome]! - site.pessoas[a.nome]!).map((s) => (
            <li key={s.nome}>
              <em>{s.nome}</em>
              <div><i style={{ width: `${(site.pessoas[s.nome]! / maior) * 100}%`, background: s.cor }} /></div>
              <b>{site.pessoas[s.nome]}</b>
            </li>
          ))}
        </ul>
      </Reveal>
    </div>
  );
}
