"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { empresa, sistemas } from "@/lib/empresa";
import { REDES, textoDe, type Rede } from "@/lib/site";
import { useSite } from "@/lib/useSite";

const ICONES: Record<Rede, string> = {
  instagram: "M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8A3.6 3.6 0 0 0 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6A3.6 3.6 0 0 0 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  facebook: "M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z",
  youtube: "M21.6 7.2a2.5 2.5 0 0 0-1.75-1.77C18.3 5 12 5 12 5s-6.3 0-7.85.43A2.5 2.5 0 0 0 2.4 7.2C2 8.76 2 12 2 12s0 3.24.4 4.8a2.5 2.5 0 0 0 1.75 1.77C5.7 19 12 19 12 19s6.3 0 7.85-.43a2.5 2.5 0 0 0 1.75-1.77c.4-1.56.4-4.8.4-4.8s0-3.24-.4-4.8zM10 15V9l5.2 3L10 15z",
  linkedin: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11.5H3zM10 9.75h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1v5.85h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75v5.29h-4z",
  tiktok: "M14 3h3c.3 2.4 1.9 4 4 4.3v3.1c-1.5 0-2.9-.5-4-1.3v6.2a5.8 5.8 0 1 1-5.8-5.8h.8v3.2a2.7 2.7 0 1 0 2 2.6z",
  github: "M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.46-1.11-1.46-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z",
};

// Rodapé no mesmo desenho do Agenndo e do Catallogo: imagem em tela cheia,
// zoom suave no scroll, véu escuro e texto que entra ao aparecer.
export default function SiteFooter() {
  const site = useSite();
  const { redes } = site;
  const email = textoDe(site, "email");
  const suporte = textoDe(site, "suporte");
  const rootRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current!, media = mediaRef.current!, veil = veilRef.current!, copy = copyRef.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { veil.style.opacity = "1"; copy.classList.add("in"); return; }

    let raf = 0;
    const update = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (r.height + vh * 0.15)));
      media.style.transform = `scale(${1.16 - 0.16 * p})`;
      veil.style.opacity = String(0.2 + 0.8 * Math.min(1, p / 0.55));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { copy.classList.add("in"); io.disconnect(); } },
      { threshold: 0.3 }
    );
    io.observe(root);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const year = new Date().getFullYear();

  return (
    <footer ref={rootRef} id="contato" className="sf">
      <div className="sf-stage">
        <div ref={mediaRef} className="sf-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/footer/footer_pc.webp" alt="" loading="lazy" aria-hidden="true" />
        </div>
        <div ref={veilRef} className="sf-veil" aria-hidden="true" />

        <div className="sf-content">
          <div ref={copyRef} className="sf-copy sf-wide">
            <div className="sf-top">
              <div className="sf-left">
                <p className="sf-eyebrow">YWP · YourWebPlace</p>
                <h3 className="sf-title">Sua ideia tem lugar aqui.</h3>
                <p className="sf-text">Do primeiro rascunho ao suporte, com a mesma equipe.</p>
                <div className="sf-actions">
                  <a className="sf-btn" href={`mailto:${email}`}>Falar com a YWP</a>
                  <a className="sf-link" href="/sistemas/">Ver sistemas</a>
                </div>
                <div className="sf-social">
                  {(Object.entries(redes) as [Rede, string][]).map(([rede, url]) => (
                    <a key={rede} href={url} target="_blank" rel="noopener noreferrer" aria-label={REDES[rede]}>
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={ICONES[rede]} /></svg>
                    </a>
                  ))}
                </div>
              </div>

              <nav className="sf-col sf-col-sys" aria-label="Sistemas">
                <h4>Sistemas</h4>
                <div>{sistemas.map((s) => <Link key={s.slug} href={`/sistemas/${s.slug}/`}>{s.nome}</Link>)}</div>
              </nav>
              <nav className="sf-col" aria-label="Empresa">
                <h4>Empresa</h4>
                <Link href="/#historia">História</Link>
                <Link href="/#equipe">Equipe</Link>
              </nav>
              <div className="sf-col">
                <h4>Contato</h4>
                <a href={`mailto:${email}`}>{email}</a>
                <a href={`mailto:${suporte}`}>{suporte}</a>
                <span>CNPJ: {empresa.cnpj}</span>
                {/* só aparece se alguém preencher em Operações, Empresa */}
                {!["", "a definir"].includes(textoDe(site, "endereco")) && <span>Endereço: {textoDe(site, "endereco")}</span>}
              </div>
            </div>

            <p className="sf-brand" aria-hidden="true">YourWebPlace</p>
            <div className="sf-bottom">
              <p>© 2024-{year} YWP (YourWebPlace). Todos os direitos reservados.</p>
              <p className="sf-produtos">
                <a href="https://www.agenndo.com.br" target="_blank" rel="noopener">Agenndo: agendamento online</a>
                <a href="https://catallogo.com.br" target="_blank" rel="noopener">Catallogo: catálogo online</a>
                <a href="/privacidade/">Política de Privacidade</a>
                <a href="/termos/">Termos de Uso</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
