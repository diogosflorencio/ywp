import Link from "next/link";
import Sky from "@/components/Sky";
import SiteFooter from "@/components/SiteFooter";
import Logo from "@/components/Logo";
import { empresa, sistemas, statusLabel, areas as equipeAreas } from "@/lib/empresa";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: empresa.nomeCompleto,
  alternateName: empresa.nome,
  url: empresa.url,
  email: empresa.email,
  description: empresa.descricao,
};

const areas = [
  { n: "01", t: "Produto", d: "Desenhamos e programamos sistemas completos, da regra de negócio à tela. Cada produto tem dono, roadmap e métricas." },
  { n: "02", t: "Infraestrutura", d: "Tudo roda sobre uma base própria na borda, com monitoramento, backups e custo acompanhado de perto." },
  { n: "03", t: "Operação", d: "Status, faturamento, impostos e custos de todos os sistemas são controlados em um painel único, interno à empresa." },
  { n: "04", t: "Suporte", d: "Atendimento direto para quem usa os sistemas, com resposta de pessoas que conhecem o código." },
];

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="hero">
        <Sky />
        <div className="container">
          <div className="nav">
            <Logo />
            <div className="nav-links">
              <a href="#empresa">Empresa</a>
              <Link href="/sistemas/">Sistemas</Link>
              <a href="#equipe" className="hide-sm">Equipe</a>
              <a href="#contato" className="hide-sm">Contato</a>
            </div>
          </div>
          <div className="hero-inner">
            <p className="eyebrow">YourWebPlace</p>
            <h1>Software feito para ficar no ar.</h1>
            <p className="lead">{empresa.descricao}</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#empresa">Conhecer a YWP</a>
              <a className="btn" href="#contato">Falar com a gente</a>
            </div>
          </div>
        </div>
        <a className="scroll-hint" href="#empresa" aria-label="Rolar para a próxima seção">Role para baixo</a>
      </header>

      <main>
        <section className="section" id="empresa">
          <div className="container">
            <p className="statement">
              A YWP existe para construir produtos digitais que funcionam de verdade, todos os dias, para qualquer tipo de usuário.
            </p>
            <dl className="facts">
              <div><dt>O que somos</dt><dd>Uma empresa de tecnologia focada em SaaS.</dd></div>
              <div><dt>Como trabalhamos</dt><dd>Poucos produtos, bem acabados, sobre uma base comum.</dd></div>
              <div><dt>Para quem</dt><dd>Quem precisa de uma ferramenta confiável, de qualquer porte.</dd></div>
            </dl>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <h2>O que a YWP faz</h2>
            <div className="areas">
              {areas.map((a) => (
                <div className="area" key={a.n}>
                  <span className="n">{a.n}</span>
                  <h3>{a.t}</h3>
                  <p>{a.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="sistemas">
          <div className="container">
            <h2>Sistemas</h2>
            <p className="sub">Os produtos que a YWP mantém e os que estão em construção.</p>
            <div className="sys-list">
              {sistemas.map((s) => (
                <Link href={`/sistemas/${s.slug}/`} className="sys-row sys-link" key={s.slug}>
                  <h3>{s.nome}</h3>
                  <p>{s.resumo}</p>
                  <span className={s.status === "no-ar" ? "tag" : "tag warn"}>{statusLabel[s.status]}</span>
                </Link>
              ))}
            </div>
            <div className="hero-actions" style={{ marginTop: 28 }}>
              <Link className="btn" href="/sistemas/">Ver cada sistema em detalhe</Link>
            </div>
          </div>
        </section>

        <section className="section" id="equipe">
          <div className="container team">
            <div>
              <p className="eyebrow">Equipe</p>
              <h2>Uma equipe que trabalha de casa</h2>
              <p className="sub">
                A YWP é remota desde o primeiro dia. Colaboradores trabalham de onde moram, com decisões
                registradas por escrito, reuniões curtas e com pauta, e suporte organizado por turnos.
              </p>
            </div>
            <div className="areas">
              {equipeAreas.map((a, i) => (
                <div className="area" key={a.nome}>
                  <span className="n">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{a.nome}</h3>
                  <p>{a.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>

      <SiteFooter />
    </>
  );
}
