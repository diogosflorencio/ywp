import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { sistemas } from "@/lib/empresa";

export const metadata: Metadata = {
  title: "Sistemas",
  description: "Conheça os sistemas da YWP: Agenndo (agendamento online), Catallogo (catálogo e vendas pelo WhatsApp) e outros produtos para a rotina de quem tem um negócio.",
  alternates: { canonical: "/sistemas/" },
};

export default function Sistemas() {
  const destaque = sistemas.filter((s) => s.site);
  const demais = sistemas.filter((s) => !s.site);
  return (
    <>
      <SiteHeader />
      <main className="container page-top">
        <p className="eyebrow">Sistemas</p>
        <h1 className="page-title">Os produtos da YWP</h1>
        <p className="page-lead">Cada sistema resolve uma rotina específica e roda sobre a mesma base de infraestrutura, monitoramento e suporte.</p>

        <h2 className="block-title">Em destaque</h2>
        <div className="sys-big">
          {destaque.map((s) => (
            <Link href={`/sistemas/${s.slug}/`} key={s.slug} className="sys-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.prints[0] && <img src={s.prints[0].src} alt="" loading="lazy" />}
              <div className="sys-card-body">
                <h3>{s.nome}</h3>
                <p className="muted">{s.categoria}</p>
                <p>{s.resumo}</p>
                <span className="more">Ver detalhes</span>
              </div>
            </Link>
          ))}
        </div>

        <h2 className="block-title">Outros sistemas</h2>
        <div className="sys-big">
          {demais.map((s) => (
            <Link href={`/sistemas/${s.slug}/`} key={s.slug} className="sys-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.prints[0].src} alt="" loading="lazy" />
              <div className="sys-card-body">
                <h3>{s.nome}</h3>
                <p className="muted">{s.categoria}</p>
                <p>{s.resumo}</p>
                <span className="more">Ver detalhes</span>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
