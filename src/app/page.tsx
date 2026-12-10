import Link from "next/link";
import Sky from "@/components/Sky";
import SiteFooter from "@/components/SiteFooter";
import Logo from "@/components/Logo";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import SystemShot from "@/components/SystemShot";
import Predio from "@/components/Predio";
import Tour from "@/components/Tour";
import { empresa, sistemas } from "@/lib/empresa";
import { fazemos, setores, totalPessoas, trajetoria, valores } from "@/lib/historia";

const org = `${empresa.url}/#empresa`;
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": org,
      name: empresa.nomeCompleto,
      alternateName: empresa.nome,
      url: empresa.url,
      logo: `${empresa.url}/logo.png`,
      email: empresa.email,
      taxID: empresa.cnpj,
      description: empresa.descricao,
      founder: { "@type": "Person", name: "Diogo Florencio" },
      sameAs: [empresa.instagram],
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: empresa.suporte, availableLanguage: "Portuguese" },
    },
    { "@type": "WebSite", name: empresa.nomeCompleto, alternateName: empresa.nome, url: empresa.url, inLanguage: "pt-BR", publisher: { "@id": org } },
    ...sistemas.filter((s) => s.site).map((s) => ({
      "@type": "SoftwareApplication",
      name: s.nome,
      url: s.site,
      description: s.resumo,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      publisher: { "@id": org },
    })),
  ],
};

const numeros = [
  { v: sistemas.length, s: "", t: "sistemas próprios", d: "do catálogo online ao controle de obra" },
  { v: totalPessoas, s: "", t: "pessoas na equipe", d: `divididas em ${setores.length} setores` },
  { v: 2026 - 2015, s: "", t: "anos desde a primeira ideia", d: "que surgiu em 2015" },
  { v: 9, s: "", t: "modelos de loja", d: "prontos no Catallogo" },
  { v: 8, s: "", t: "segmentos atendidos", d: "com página própria no Agenndo" },
  { v: 0, s: "%", t: "de comissão", d: "sobre as vendas no Catallogo" },
  { v: 24, s: "h", t: "no ar", d: "todos os sistemas disponíveis a qualquer momento" },
];

const maiorSetor = Math.max(...setores.map((s) => s.pessoas));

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
              <a href="#historia">História</a>
              <Link href="/sistemas/">Sistemas</Link>
              <a href="#equipe" className="hide-sm">Equipe</a>
              <a href="#contato" className="hide-sm">Contato</a>
            </div>
          </div>
          <div className="hero-inner">
            <p className="eyebrow">YourWebPlace</p>
            <h1>Onde boas ideias viram sistemas.</h1>
            <p className="lead">{empresa.descricao}</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#empresa">Conhecer a YWP</a>
              <a className="btn" href="#contato">Falar com a gente</a>
            </div>
            <p className="hero-produtos">
              Somos a empresa do <a href="https://www.agenndo.com.br" target="_blank" rel="noopener">Agenndo</a>, de agendamento online, e do{" "}
              <a href="https://catallogo.com.br" target="_blank" rel="noopener">Catallogo</a>, de catálogo e vendas.
            </p>
          </div>
        </div>
        <a className="scroll-hint" href="#empresa" aria-label="Rolar para a próxima seção">Role para baixo</a>
      </header>

      <main>
        <section className="section t-claro" id="empresa">
          <div className="container">
            <Reveal>
              <p className="statement">
                Todo negócio tem uma tarefa que rouba o dia. <em>A gente transforma essa tarefa em sistema</em> e depois cuida dele junto com você.
              </p>
            </Reveal>
            <div className="mosaico">
              {numeros.map((n, i) => (
                <Reveal key={n.t} delay={(i % 4) * 70} className={`peca peca-${i + 1}`}>
                  <strong><CountUp to={n.v} suffix={n.s} /></strong>
                  <span>{n.t}</span>
                  <small>{n.d}</small>
                </Reveal>
              ))}
              <Reveal delay={210} className="peca peca-8">
                <span>Pessoas por setor</span>
                <ul className="barras">
                  {[...setores].sort((a, b) => b.pessoas - a.pessoas).map((s) => (
                    <li key={s.nome}>
                      <em>{s.nome}</em>
                      <div><i style={{ width: `${(s.pessoas / maiorSetor) * 100}%`, background: s.cor }} /></div>
                      <b>{s.pessoas}</b>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="section t-roxo" id="historia">
          <div className="container">
            <Reveal>
              <p className="eyebrow">Trajetória</p>
              <h2>Começou atrás de um balcão</h2>
              <p className="sub">Diogo Florencio, fundador da YourWebPlace, não começou numa sala cheia de computadores. Começou vendo de perto o trabalho que um sistema simples resolveria.</p>
            </Reveal>
            <ol className="linha">
              {trajetoria.map((t, i) => (
                <li key={t.ano}>
                  <Reveal delay={i * 60}>
                    <span className="ano">{t.ano}</span>
                    <h3>{t.titulo}</h3>
                    <p>{t.texto}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
            <div className="valores">
              {valores.map((v) => (
                <div key={v.titulo}>
                  <h3>{v.titulo}</h3>
                  <p>{v.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section t-claro">
          <div className="container">
            <Reveal>
              <h2>O que a YWP faz</h2>
              <p className="sub">Do primeiro rabisco até o sistema funcionando e alguém atendendo o telefone.</p>
            </Reveal>
            <div className="faz">
              {fazemos.map((f, i) => (
                <Reveal key={f.titulo} delay={(i % 3) * 70} className={`faz-item faz-${i + 1}`}>
                  <h3>{f.titulo}</h3>
                  <p>{f.texto}</p>
                  <ul>{f.itens.map((x) => <li key={x}>{x}</li>)}</ul>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="sistemas">
          <div className="container">
            <Reveal>
              <h2>Sistemas</h2>
              <p className="sub">Cada produto resolve uma rotina e roda sobre a mesma base.</p>
            </Reveal>
            <div className="sys-grid">
              {sistemas.map((s, i) => (
                <Reveal key={s.slug} delay={(i % 4) * 70}>
                  <Link href={`/sistemas/${s.slug}/`} className="sys-tile">
                    <div className="sys-tile-img"><SystemShot s={s} /></div>
                    <div className="sys-tile-body">
                      <h3>{s.nome}</h3>
                      <p>{s.categoria}</p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="section t-claro">
          <div className="container">
            <Reveal>
              <h2>Por dentro dos produtos</h2>
              <p className="sub">Escolha um sistema e veja o que ele faz, tela por tela.</p>
            </Reveal>
            <Tour />
          </div>
        </section>

        <section className="section t-verde" id="equipe">
          <div className="container">
            <Reveal>
              <p className="eyebrow">Equipe</p>
              <h2>O prédio da YWP</h2>
              <p className="sub">Cada andar é um setor. Cada janela acesa é uma pessoa trabalhando nele.</p>
            </Reveal>
            <Predio />
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
