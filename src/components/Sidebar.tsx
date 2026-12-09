"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

const groups = [
  { titulo: "Geral", itens: [{ href: "/painel/", nome: "Visão geral" }, { href: "/painel/sistemas/", nome: "Sistemas" }] },
  {
    titulo: "Financeiro",
    itens: [
      { href: "/painel/faturamento/", nome: "Faturamento" },
      { href: "/painel/custos/", nome: "Custos" },
      { href: "/painel/impostos/", nome: "Impostos" },
    ],
  },
  { titulo: "Empresa", itens: [{ href: "/painel/empresa/", nome: "Dados da empresa" }] },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="side">
      <Link href="/" className="logo">YW<span>P</span></Link>
      <nav aria-label="Painel">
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
        <ThemeToggle />
        <Link href="/login/" className="btn" style={{ justifyContent: "center" }}>Sair</Link>
      </div>
    </aside>
  );
}
