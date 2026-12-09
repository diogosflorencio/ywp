import Link from "next/link";
import Sky from "@/components/Sky";
import SiteFooter from "@/components/SiteFooter";
import Logo from "@/components/Logo";
import Reveal from "@/components/Reveal";
import CountUp from "@/components/CountUp";
import SystemShot from "@/components/SystemShot";
import BrowserFrame from "@/components/BrowserFrame";
import { BarChart } from "@/components/Charts";
import { empresa, sistemas, areas as equipeAreas } from "@/lib/empresa";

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
            <h1>Onde boas ideias viram sistemas.</h1>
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
            <Reveal>
              <p className="statement">
                A YWP existe para construir produtos digitais que funcionam de verdade, todos os dias, para qualquer tipo de usuário.
              </p>
            </Reveal>
            <div className="numbers">
              <Reveal><div><strong><CountUp to={sistemas.length} /></strong><span>sistemas próprios</span></div></Reveal>
              <Reveal delay={80}><div><strong><CountUp to={5} /></strong><span>engenheiros na equipe</span></div></Reveal>
              <Reveal delay={160}><div><strong><CountUp to={equipeAreas.length} /></strong><span>áreas da empresa</span></div></Reveal>
              <Reveal delay={240}><div><strong><CountUp to={24} suffix="h" /></strong><span>monitoramento contínuo</span></div></Reveal>
            </div>
            <dl className="facts">
              <div><dt>O que somos</dt><dd>Uma empresa de tecnologia que cria e opera seus próprios sistemas.</dd></div>
              <div><dt>Como trabalhamos</dt><dd>Poucos produtos, bem acabados, sobre uma base comum.</dd></div>
              <div><dt>Para quem</dt><dd>Quem precisa de uma ferramenta confiável, de qualquer porte.</dd></div>
            </dl>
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
            <div className="hero-actions" style={{ marginTop: 32 }}>
              <Link className="btn" href="/sistemas/">Ver cada sistema em detalhe</Link>
            </div>
          </div>
        </section>

        <section className="section showcase">
          <div className="container">
            <Reveal>
              <h2>Por dentro dos produtos</h2>
              <p className="sub">Telas reais do Agenndo e do Catallogo, os dois sistemas com maior uso.</p>
            </Reveal>
            <div className="show-pair">
              <Reveal className="show-a">
                <BrowserFrame src="/prints/agenndo-2.webp" alt="Agenda do Agenndo" url="agenndo.com.br" w={1600} h={925} />
              </Reveal>
              <Reveal className="show-b" delay={140}>
                <BrowserFrame src="/prints/catallogo-2.webp" alt="Catálogo do Catallogo" url="catallogo.com.br" w={1600} h={925} />
              </Reveal>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <Reveal><h2>O que a YWP faz</h2></Reveal>
            <div className="areas">
              {areas.map((a, i) => (
                <Reveal key={a.n} delay={i * 80}>
                  <div className="area">
                    <span className="n">{a.n}</span>
                    <h3>{a.t}</h3>
                    <p>{a.d}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="section ops">
          <div className="container ops-grid">
            <Reveal>
              <p className="eyebrow">Operação</p>
              <h2>Tudo acompanhado em um só lugar</h2>
              <p className="sub">Status, faturamento, custos e impostos de cada sistema ficam reunidos nas operações internas da YWP, para decidir com número e não com palpite.</p>
            </Reveal>
            <Reveal delay={120}>
              <div className="card ops-card">
                <h3>Faturamento por mês <span className="muted">(exemplo)</span></h3>
                <BarChart data={[18, 24, 22, 31, 36, 42]} labels={["Jul", "Ago", "Set", "Out", "Nov", "Dez"]} height={200} />
                <div className="uptime" aria-label="Disponibilidade dos últimos 30 dias (exemplo)">
                  {Array.from({ length: 30 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 25}ms` }} />)}
                </div>
                <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Disponibilidade, últimos 30 dias (exemplo)</p>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="section" id="equipe">
          <div className="container team">
            <div>
              <p className="eyebrow">Equipe</p>
              <h2>Quem faz a YWP</h2>
              <p className="sub">
                O trabalho é dividido em áreas, cada uma com responsáveis definidos, para que produto, finanças e atendimento andem juntos.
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
