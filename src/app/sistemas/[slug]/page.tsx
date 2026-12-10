import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import BrowserFrame from "@/components/BrowserFrame";
import { empresa, sistemas } from "@/lib/empresa";

export const dynamicParams = false;

export function generateStaticParams() {
  return sistemas.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = sistemas.find((x) => x.slug === slug);
  if (!s) return {};
  return {
    title: `${s.nome}: ${s.categoria}`,
    description: s.resumo,
    alternates: { canonical: `/sistemas/${s.slug}/` },
    openGraph: {
      title: `${s.nome}: ${s.categoria}`,
      description: s.resumo,
      url: `/sistemas/${s.slug}/`,
      siteName: "YourWebPlace",
      locale: "pt_BR",
      type: "website",
      images: [{ url: s.prints[0].src, width: s.prints[0].w, height: s.prints[0].h, alt: `Tela do ${s.nome}` }],
    },
    twitter: { card: "summary_large_image", images: [s.prints[0].src] },
  };
}

export default async function SistemaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = sistemas.find((x) => x.slug === slug);
  if (!s) notFound();
  const noAr = s.status === "no-ar";
  const host = s.site ? s.site.replace(/^https?:\/\//, "") : "";

  return (
    <>
      <SiteHeader />
      {s.site && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: s.nome,
              url: s.site,
              description: s.descricao,
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              publisher: { "@type": "Organization", name: empresa.nomeCompleto, url: empresa.url },
            }),
          }}
        />
      )}
      <main className="container page-top">
        <Link href="/sistemas/" className="back">Todos os sistemas</Link>
        <div className="sys-head">
          <div>
            <p className="eyebrow">{s.categoria}</p>
            <h1 className="page-title">{s.nome}</h1>
            <p className="page-lead">{s.resumo}</p>
            <div className="hero-actions">
              {s.site && <a className="btn btn-primary" href={s.site} target="_blank" rel="noopener">Abrir {s.nome}</a>}
            </div>
          </div>
        </div>

        {s.prints[0] && (
          <div className="sys-hero-print">
            <BrowserFrame src={s.prints[0].src} alt={`${s.nome}: ${s.prints[0].legenda}`} url={host} w={s.prints[0].w} h={s.prints[0].h} />
          </div>
        )}

        <section className="sys-sec">
          <h2 className="block-title">O que é</h2>
          <p className="sys-desc">{s.descricao}</p>
        </section>

        {s.numeros.length > 0 && (
          <section className="sys-sec">
            <h2 className="block-title">Em números</h2>
            <div className="stats">
              {s.numeros.map((n) => (
                <div key={n.rotulo} className="stat">
                  <div className="stat-v">{n.valor}</div>
                  <div className="stat-l">{n.rotulo}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="sys-sec">
          <h2 className="block-title">Principais recursos</h2>
          <div className="areas">
            {s.recursos.map((r, i) => (
              <div className="area" key={r.titulo}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{r.titulo}</h3>
                <p>{r.texto}</p>
              </div>
            ))}
          </div>
        </section>

        {s.prints.length > 1 && (
          <section className="sys-sec">
            <h2 className="block-title">Telas</h2>
            <div className="prints">
              {s.prints.slice(1).map((p) => (
                <div key={p.src}>
                  <BrowserFrame src={p.src} alt={`${s.nome}: ${p.legenda}`} url={host} w={p.w} h={p.h} />
                  <p className="caption">{p.legenda}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {!noAr && (
          <section className="sys-sec">
            <div className="soon">
              <h2 className="block-title" style={{ marginBottom: 8 }}>Em desenvolvimento</h2>
              <p className="muted">Este sistema ainda está em construção. Telas e números entram aqui quando houver uma versão no ar.</p>
            </div>
          </section>
        )}

        <section className="sys-sec">
          <h2 className="block-title">Tecnologia</h2>
          <div className="chips">{s.stack.map((t) => <span key={t} className="chip">{t}</span>)}</div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
