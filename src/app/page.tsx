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
              <a href="#sistemas">Sistemas</a>
              <a href="#empresa" className="hide-sm">Empresa</a>
              <a href="#contato" className="hide-sm">Contato</a>
              <ThemeToggle />
            </div>
          </div>
          <div className="hero-inner">
            <h1>Sistemas que pequenos negócios usam todo dia.</h1>
            <p className="lead">{empresa.descricao}</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#sistemas">Ver sistemas</a>
              <a className="btn" href="#contato">Falar com a YWP</a>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="section" id="sistemas">
          <div className="container">
            <h2>Nossos sistemas</h2>
            <p className="sub">Produtos independentes, com a mesma base de infraestrutura, monitoramento e padrão de segurança.</p>
            <div className="sys-list">
              {sistemas.map((s) => (
                <div className="sys-row" key={s.slug}>
                  <h3>{s.nome}</h3>
                  <p>{s.resumo}</p>
                  <span className={s.status === "operacional" ? "tag" : "tag warn"}>
                    {s.status === "operacional" ? "No ar" : "Em breve"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="empresa">
          <div className="container">
            <h2>Como a YWP trabalha</h2>
            <div className="pillars">
              <div>
                <h3>Produto antes de tudo</h3>
                <p>Cada sistema nasce de uma rotina real e só cresce quando o usuário usa de verdade.</p>
              </div>
              <div>
                <h3>Infraestrutura compartilhada</h3>
                <p>Os sistemas rodam sobre a mesma base, com status, custos e métricas acompanhados em um só lugar.</p>
              </div>
              <div>
                <h3>Suporte para quem usa</h3>
                <p>O atendimento é voltado ao usuário do sistema, que é quem precisa da ferramenta funcionando.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer" id="contato">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link href="/" className="logo">YW<span>P</span></Link>
              <p style={{ marginTop: 12, color: "var(--text-muted)", maxWidth: "34ch", fontSize: 15 }}>
                {empresa.nomeCompleto}. Sistemas SaaS para pequenos negócios.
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
