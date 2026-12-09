import Link from "next/link";
import Sky from "@/components/Sky";
import ThemeToggle from "@/components/ThemeToggle";
import { empresa, sistemas } from "@/lib/empresa";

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
            <Link href="/" className="logo">YW<span>P</span></Link>
            <div className="nav-links">
              <a href="#empresa">Empresa</a>
              <a href="#sistemas" className="hide-sm">Sistemas</a>
              <a href="#contato" className="hide-sm">Contato</a>
              <ThemeToggle />
            </div>
          </div>
          <div className="hero-inner">
            <p className="eyebrow">Your Webplace</p>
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
            <h2>Sistemas em operação</h2>
            <p className="sub">Os produtos que a YWP mantém hoje.</p>
            <div className="inline-sys">
              {sistemas.map((s) => (
                <span key={s.slug} className="btn" style={{ cursor: "default" }}>
                  {s.nome} <span className={s.status === "operacional" ? "tag" : "tag warn"}>{s.status === "operacional" ? "No ar" : "Em breve"}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-band">
          <div className="container row">
            <h2 style={{ maxWidth: "20ch" }}>Quer conversar com a YWP?</h2>
            <a className="btn btn-primary" href={`mailto:${empresa.email}`}>{empresa.email}</a>
          </div>
        </section>
      </main>

      <footer className="footer" id="contato">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link href="/" className="logo">YW<span>P</span></Link>
              <p style={{ marginTop: 12, color: "var(--text-muted)", maxWidth: "34ch", fontSize: 15 }}>
                {empresa.nomeCompleto}. Empresa de tecnologia, sistemas SaaS.
              </p>
            </div>
            <div>
              <h4>Sistemas</h4>
              <ul>{sistemas.map((s) => <li key={s.slug}>{s.nome}</li>)}</ul>
            </div>
            <div>
              <h4>Contato</h4>
              <ul>
                <li><a href={`mailto:${empresa.email}`}>{empresa.email}</a></li>
                <li><a href={`mailto:${empresa.suporte}`}>{empresa.suporte}</a></li>
              </ul>
            </div>
            <div>
              <h4>Empresa</h4>
              <ul>
                <li>CNPJ: {empresa.cnpj}</li>
                <li>Endereço: {empresa.endereco}</li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} YWP. Todos os direitos reservados.</span>
            <Link href="/painel/">Acesso interno</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
