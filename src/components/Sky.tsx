"use client";

import { useEffect, useRef } from "react";

type Star = { x: number; y: number; z: number; r: number; ph: number; sp: number; warm: number };
type Cloud = { x: number; y: number; s: number; v: number; sprite: number; a: number };
type Shoot = { x: number; y: number; vx: number; vy: number; life: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// Gera um sprite de nuvem: vários círculos com gradiente radial suave.
function cloudSprite(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 520; c.height = 200;
  const g = c.getContext("2d")!;
  const n = 26;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = 70 + t * 380 + rnd(-20, 20);
    const bump = Math.sin(t * Math.PI);
    const y = 120 - bump * rnd(10, 44) + rnd(-8, 8);
    const r = 34 + bump * rnd(18, 48);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,0.55)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.22)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return c;
}

export default function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, t = 0;
    let dark = true;
    let mx = 0, my = 0, tx = 0, ty = 0; // parallax suavizado
    let stars: Star[] = [];
    let clouds: Cloud[] = [];
    let sprites: HTMLCanvasElement[] = [];
    let shoots: Shoot[] = [];
    let milky: { x: number; y: number; r: number; a: number }[] = [];
    let nextShoot = rnd(2, 5);

    const build = () => {
      const area = w * h;
      stars = Array.from({ length: Math.min(900, Math.floor(area / 1400)) }, () => {
        const z = Math.random();
        return { x: Math.random(), y: Math.random(), z, r: 0.35 + z * 1.25, ph: rnd(0, 6.28), sp: rnd(0.6, 2.2), warm: Math.random() };
      });
      // Via Láctea: faixa diagonal de pontos densos e translúcidos
      milky = Array.from({ length: 1400 }, () => {
        const u = Math.random();
        const off = (Math.random() + Math.random() + Math.random() - 1.5) * 0.16;
        return { x: u, y: 0.85 - u * 0.7 + off, r: rnd(0.3, 1.1), a: rnd(0.15, 0.7) * (1 - Math.abs(off) * 3.5) };
      });
      sprites = Array.from({ length: 4 }, cloudSprite);
      clouds = Array.from({ length: Math.max(6, Math.floor(w / 190)) }, (_, i) => ({
        x: rnd(-0.1, 1.1), y: rnd(0.08, 0.7), s: rnd(0.7, 1.7), v: rnd(0.006, 0.02), sprite: i % sprites.length, a: rnd(0.55, 1),
      }));
    };

    const resize = () => {
      const p = canvas.parentElement!;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = p.clientWidth; h = p.clientHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    };

    const readTheme = () => { dark = document.documentElement.dataset.theme === "dark"; };

    const drawNight = (dt: number) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#02060a");
      g.addColorStop(0.6, "#07110f");
      g.addColorStop(1, "#0c1512");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // brilho do horizonte
      const hg = ctx.createRadialGradient(w * 0.5, h * 1.05, 0, w * 0.5, h * 1.05, w * 0.75);
      hg.addColorStop(0, "rgba(62,207,184,0.20)");
      hg.addColorStop(0.5, "rgba(62,207,184,0.05)");
      hg.addColorStop(1, "rgba(62,207,184,0)");
      ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);

      // Via Láctea
      ctx.save();
      ctx.translate(-mx * 6, -my * 6);
      const band = ctx.createLinearGradient(0, h * 0.9, w, h * 0.1);
      band.addColorStop(0, "rgba(180,225,215,0)");
      band.addColorStop(0.5, "rgba(180,225,215,0.07)");
      band.addColorStop(1, "rgba(180,225,215,0)");
      ctx.save(); ctx.filter = "blur(26px)"; ctx.fillStyle = band;
      ctx.translate(w / 2, h / 2); ctx.rotate(-0.5); ctx.fillRect(-w, -h * 0.13, w * 2, h * 0.26);
      ctx.restore();
      ctx.fillStyle = "#dff3ee";
      for (const m of milky) {
        ctx.globalAlpha = Math.max(0, m.a) * 0.55;
        ctx.fillRect(m.x * w, m.y * h, m.r, m.r);
      }
      ctx.restore();

      // estrelas com 3 camadas de paralaxe e cintilação
      for (const s of stars) {
        const px = s.x * w - mx * (4 + s.z * 22);
        const py = s.y * h - my * (4 + s.z * 22);
        const tw = 0.65 + 0.35 * Math.sin(t * s.sp + s.ph);
        ctx.globalAlpha = (0.35 + s.z * 0.65) * tw;
        ctx.fillStyle = s.warm > 0.8 ? "#ffe9c9" : s.warm < 0.2 ? "#cfeee8" : "#ffffff";
        ctx.beginPath(); ctx.arc(px, py, s.r, 0, 6.2832); ctx.fill();
        if (s.r > 1.35) {
          ctx.globalAlpha *= 0.35;
          ctx.fillRect(px - s.r * 4, py - 0.4, s.r * 8, 0.8);
          ctx.fillRect(px - 0.4, py - s.r * 4, 0.8, s.r * 8);
        }
      }

      // lua
      const mxp = w * 0.82 - mx * 14, myp = h * 0.24 - my * 14, mr = Math.min(46, w * 0.05 + 14);
      const glow = ctx.createRadialGradient(mxp, myp, mr * 0.6, mxp, myp, mr * 5);
      glow.addColorStop(0, "rgba(220,245,238,0.28)");
      glow.addColorStop(1, "rgba(220,245,238,0)");
      ctx.globalAlpha = 1; ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(mxp, myp, mr * 5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "#e9f4f0";
      ctx.beginPath(); ctx.arc(mxp, myp, mr, 0, 6.2832); ctx.fill();
      ctx.fillStyle = "rgba(120,150,145,0.28)";
      [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.3], [-0.05, 0.4, 0.15], [0.3, -0.35, 0.12]].forEach(([a, b, r]) => {
        ctx.beginPath(); ctx.arc(mxp + a * mr, myp + b * mr, r * mr, 0, 6.2832); ctx.fill();
      });

      // estrelas cadentes
      if (!reduce) {
        nextShoot -= dt;
        if (nextShoot <= 0) {
          nextShoot = rnd(3, 8);
          const a = rnd(0.35, 0.6);
          shoots.push({ x: rnd(0.1, 0.8) * w, y: rnd(0.02, 0.35) * h, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, life: 1 });
        }
        shoots = shoots.filter((s) => s.life > 0);
        for (const s of shoots) {
          s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.1;
          const l = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.18, s.y - s.vy * 0.18);
          l.addColorStop(0, `rgba(255,255,255,${Math.max(0, s.life)})`);
          l.addColorStop(1, "rgba(255,255,255,0)");
          ctx.globalAlpha = 1; ctx.strokeStyle = l; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.18, s.y - s.vy * 0.18); ctx.stroke();
        }
      }
    };

    const drawDay = (dt: number) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#9fc9d6");
      g.addColorStop(0.55, "#d3e6e6");
      g.addColorStop(1, "#f7f6f2");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // sol
      const sx = w * 0.8 - mx * 12, sy = h * 0.2 - my * 12;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(w, h) * 0.5);
      sg.addColorStop(0, "rgba(255,248,225,0.95)");
      sg.addColorStop(0.08, "rgba(255,244,210,0.75)");
      sg.addColorStop(0.3, "rgba(255,244,214,0.22)");
      sg.addColorStop(1, "rgba(255,244,214,0)");
      ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);

      // nuvens em 2 profundidades
      for (const c of clouds) {
        if (!reduce) { c.x += c.v * dt * 0.6; if (c.x > 1.25) c.x = -0.35; }
        const sp = sprites[c.sprite];
        const cw = sp.width * c.s, ch = sp.height * c.s;
        const par = 6 + c.s * 16;
        ctx.globalAlpha = c.a * 0.9;
        ctx.drawImage(sp, c.x * w - cw / 2 - mx * par, c.y * h - ch / 2 - my * par, cw, ch);
      }
      ctx.globalAlpha = 1;
    };

    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      t += dt;
      mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      ctx.globalAlpha = 1;
      if (dark) drawNight(dt); else drawDay(dt);
      ctx.globalAlpha = 1;
      if (!reduce) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onTheme = () => { readTheme(); if (reduce) frame(performance.now()); };
    const onResize = () => { resize(); if (reduce) frame(performance.now()); };

    readTheme(); resize();
    if (reduce) frame(performance.now()); else raf = requestAnimationFrame(frame);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("ywp-theme", onTheme);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("ywp-theme", onTheme);
    };
  }, []);

  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
