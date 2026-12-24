"use client";
import { useEffect, useRef, useState } from "react";

/** Conta de zero até o número quando ele entra na tela. Sem isso acontecer, mostra o número certo. */
export default function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);
  useEffect(() => {
    setV(to);
    const el = ref.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // já na tela (ou passado): não zera o que a pessoa está lendo
    if (!el || reduce || typeof IntersectionObserver === "undefined" || el.getBoundingClientRect().top < window.innerHeight) return;
    setV(0);
    let quadro = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 900;
      const tick = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - t0) / dur));
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) quadro = requestAnimationFrame(tick);
      };
      quadro = requestAnimationFrame(tick);
    });
    io.observe(el);
    // o número do painel pode chegar no meio da contagem: a anterior para aqui
    return () => {
      io.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [to]);
  return <span ref={ref}>{v}{suffix}</span>;
}
