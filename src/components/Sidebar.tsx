"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  { titulo: "Geral", itens: [{ href: "/operacoes/", nome: "Visão geral" }, { href: "/operacoes/sistemas/", nome: "Sistemas" }] },
  {
    titulo: "Financeiro",
    itens: [
      { href: "/operacoes/faturamento/", nome: "Faturamento" },
      { href: "/operacoes/custos/", nome: "Custos" },
      { href: "/operacoes/impostos/", nome: "Impostos" },
    ],
  },
  { titulo: "Empresa", itens: [{ href: "/operacoes/empresa/", nome: "Dados da empresa" }] },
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
        <Link href="/login/" className="btn" style={{ justifyContent: "center" }}>Sair</Link>
      </div>
    </aside>
  );
}
