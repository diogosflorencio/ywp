"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  { titulo: "Geral", itens: [{ href: "/operacoes/", nome: "Visão geral" }, { href: "/operacoes/assinaturas/", nome: "Assinaturas" }, { href: "/operacoes/sistemas/", nome: "Sistemas" }, { href: "/operacoes/funil/", nome: "Funil" }, { href: "/operacoes/planos/", nome: "Planejamento" }] },
  {
    titulo: "Financeiro",
    itens: [
      { href: "/operacoes/faturamento/", nome: "Faturamento" },
      { href: "/operacoes/notas/", nome: "Notas fiscais" },
      { href: "/operacoes/custos/", nome: "Custos" },
      { href: "/operacoes/impostos/", nome: "Impostos" },
      { href: "/operacoes/fiscal/", nome: "Central fiscal" },
    ],
  },
  { titulo: "Empresa", itens: [{ href: "/operacoes/empresa/", nome: "A empresa" }] },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="side">
      <Link href="/" className="logo">YWP</Link>
      <nav aria-label="Operações">
        {groups.map((g) => (
          <div key={g.titulo}>
            <div className="group">{g.titulo}</div>
            {g.itens.map((i) => (
              <Link key={i.href} href={i.href} className="item" aria-current={path === i.href || path === i.href.slice(0, -1) ? "page" : undefined}>
                {i.nome}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="side-foot">
        <button
          type="button"
          className="btn"
          style={{ justifyContent: "center" }}
          onClick={() => void fetch("/api/auth/sair", { method: "POST" }).finally(() => window.location.assign("/login/"))}
        >
          Sair
        </button>
      </div>
    </aside>
  );
}
