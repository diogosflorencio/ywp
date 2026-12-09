"use client";

import { useEffect, useRef } from "react";

type Star = { x: number; y: number; z: number; r: number; ph: number; sp: number; warm: number };
type Shoot = { x: number; y: number; vx: number; vy: number; life: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// Pseudo-aleatório determinístico: a lua tem sempre o mesmo rosto.
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// Desenha a lua uma vez num sprite: superfície, mares, crateras com relevo e sombra lateral.
function moonSprite(r: number, dpr: number): HTMLCanvasElement {
  const size = Math.ceil(r * 2 * dpr);
  const c = document.createElement("canvas");
  c.width = size; c.height = size;
  const g = c.getContext("2d")!;
  const R = size / 2;
  const rand = seeded(42);

  g.save();
  g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.clip();

  // base: cinza quente com leve escurecimento na borda
  const base = g.createRadialGradient(R * 0.85, R * 0.8, R * 0.1, R, R, R);
  base.addColorStop(0, "#f3f1ea");
  base.addColorStop(0.7, "#d6d3ca");
  base.addColorStop(1, "#aaa89f");
  g.fillStyle = base; g.fillRect(0, 0, size, size);

  // mares (regiões escuras e suaves)
  const maria = [
    [-0.28, -0.22, 0.34, 0.34], [0.18, -0.3, 0.26, 0.3], [0.32, 0.02, 0.2, 0.26],
    [-0.1, 0.18, 0.3, 0.28], [-0.4, 0.2, 0.16, 0.2], [0.05, 0.5, 0.18, 0.2],
  ];
  g.filter = `blur(${Math.max(2, R * 0.05)}px)`;
  for (const [x, y, rx, a] of maria) {
    const gr = g.createRadialGradient(R + x * R, R + y * R, 0, R + x * R, R + y * R, rx * R);
    gr.addColorStop(0, `rgba(88,92,96,${a})`);
    gr.addColorStop(1, "rgba(88,92,96,0)");
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  }
  g.filter = "none";

  // crateras: interior escuro, borda clara do lado da luz, sombra do lado oposto
  for (let i = 0; i < 70; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 0.93;
    const x = R + Math.cos(a) * d * R, y = R + Math.sin(a) * d * R;
    const cr = (0.012 + Math.pow(rand(), 2.4) * 0.085) * R;
    const squash = 1 - d * 0.35; // achata perto da borda
    g.save();
    g.translate(x, y); g.rotate(a); g.scale(squash, 1);
    const inner = g.createRadialGradient(-cr * 0.25, -cr * 0.25, cr * 0.1, 0, 0, cr);
    inner.addColorStop(0, "rgba(70,72,74,0.05)");
    inner.addColorStop(0.75, "rgba(70,72,74,0.28)");
    inner.addColorStop(1, "rgba(70,72,74,0.10)");
    g.fillStyle = inner;
    g.beginPath(); g.arc(0, 0, cr, 0, Math.PI * 2); g.fill();
    g.lineWidth = Math.max(0.6, cr * 0.18);
    g.strokeStyle = "rgba(255,255,255,0.38)";
    g.beginPath(); g.arc(0, 0, cr, Math.PI * 0.95, Math.PI * 1.95); g.stroke();
    g.strokeStyle = "rgba(40,42,44,0.28)";
    g.beginPath(); g.arc(0, 0, cr, -Math.PI * 0.05, Math.PI * 0.95); g.stroke();
    g.restore();
  }

  // raios de ejeção ao redor de uma cratera grande (estilo Tycho)
  g.globalAlpha = 0.18; g.strokeStyle = "#fff"; g.lineWidth = Math.max(0.5, R * 0.006);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, l = rand() * 0.34 + 0.08;
    g.beginPath();
    g.moveTo(R - 0.12 * R + Math.cos(a) * 0.05 * R, R + 0.55 * R + Math.sin(a) * 0.05 * R);
    g.lineTo(R - 0.12 * R + Math.cos(a) * l * R, R + 0.55 * R + Math.sin(a) * l * R);
    g.stroke();
  }
  g.globalAlpha = 1;

  // sombra de fase: luz vem da esquerda, terminador suave à direita
  const shade = g.createLinearGradient(0, 0, size, 0);
  shade.addColorStop(0, "rgba(6,10,12,0)");
  shade.addColorStop(0.45, "rgba(6,10,12,0)");
  shade.addColorStop(0.8, "rgba(6,10,12,0.5)");
  shade.addColorStop(1, "rgba(6,10,12,0.86)");
  g.fillStyle = shade; g.fillRect(0, 0, size, size);

  // escurecimento de limbo (bordas)
  const limb = g.createRadialGradient(R, R, R * 0.72, R, R, R);
  limb.addColorStop(0, "rgba(0,0,0,0)");
  limb.addColorStop(1, "rgba(0,0,0,0.38)");
  g.fillStyle = limb; g.fillRect(0, 0, size, size);

  g.restore();
  return c;
}

export default function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, raf = 0, t = 0;
    let mx = 0, my = 0, tx = 0, ty = 0;
    let stars: Star[] = [];
    let shoots: Shoot[] = [];
    let milky: { x: number; y: number; r: number; a: number }[] = [];
    let moon: HTMLCanvasElement | null = null;
    let moonR = 40;
    let nextShoot = rnd(2, 5);

    const build = () => {
      stars = Array.from({ length: Math.min(900, Math.floor((w * h) / 1400)) }, () => {
        const z = Math.random();
        return { x: Math.random(), y: Math.random(), z, r: 0.35 + z * 1.25, ph: rnd(0, 6.28), sp: rnd(0.6, 2.2), warm: Math.random() };
      });
      milky = Array.from({ length: 1400 }, () => {
        const u = Math.random();
        const off = (Math.random() + Math.random() + Math.random() - 1.5) * 0.16;
        return { x: u, y: 0.85 - u * 0.7 + off, r: rnd(0.3, 1.1), a: rnd(0.15, 0.7) * (1 - Math.abs(off) * 3.5) };
      });
      moonR = Math.max(34, Math.min(74, w * 0.052));
      moon = moonSprite(moonR, dpr);
    };

    const resize = () => {
      const p = canvas.parentElement!;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = p.clientWidth; h = p.clientHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    };

    const drawMoon = () => {
      if (!moon) return;
      const cx = w * 0.8 - mx * 14, cy = h * 0.25 - my * 14, r = moonR;
      const breathe = reduce ? 1 : 0.94 + 0.06 * Math.sin(t * 0.6);

      // halo largo e suave
      const halo = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 7);
      halo.addColorStop(0, `rgba(214,238,232,${0.30 * breathe})`);
      halo.addColorStop(0.25, `rgba(190,226,218,${0.11 * breathe})`);
      halo.addColorStop(1, "rgba(190,226,218,0)");
      ctx.globalAlpha = 1; ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(cx, cy, r * 7, 0, 6.2832); ctx.fill();

      // anel de halo (refração em cristais de gelo)
      ctx.strokeStyle = "rgba(200,232,226,0.028)"; ctx.lineWidth = r * 0.5;
      ctx.beginPath(); ctx.arc(cx, cy, r * 3.9, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = "rgba(200,232,226,0.014)"; ctx.lineWidth = r * 0.25;
      ctx.beginPath(); ctx.arc(cx, cy, r * 4.6, 0, 6.2832); ctx.stroke();

      // brilho imediato ao redor do disco
      const near = ctx.createRadialGradient(cx, cy, r * 0.98, cx, cy, r * 1.7);
      near.addColorStop(0, `rgba(240,250,246,${0.55 * breathe})`);
      near.addColorStop(1, "rgba(240,250,246,0)");
      ctx.fillStyle = near;
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.7, 0, 6.2832); ctx.fill();

      // disco com relevo
      ctx.drawImage(moon, cx - r, cy - r, r * 2, r * 2);

      // luz secundária (earthshine) no lado escuro
      const es = ctx.createRadialGradient(cx + r * 0.45, cy, 0, cx + r * 0.45, cy, r * 1.1);
      es.addColorStop(0, "rgba(120,150,160,0.10)");
      es.addColorStop(1, "rgba(120,150,160,0)");
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.clip();
      ctx.fillStyle = es; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
    };

    const draw = (dt: number) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#02060a");
      g.addColorStop(0.6, "#07110f");
      g.addColorStop(1, "#0c1512");
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      const hg = ctx.createRadialGradient(w * 0.5, h * 1.05, 0, w * 0.5, h * 1.05, w * 0.75);
      hg.addColorStop(0, "rgba(62,207,184,0.20)");
      hg.addColorStop(0.5, "rgba(62,207,184,0.05)");
      hg.addColorStop(1, "rgba(62,207,184,0)");
      ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);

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

      ctx.globalAlpha = 1;
      drawMoon();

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
      ctx.globalAlpha = 1;
    };

    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      t += dt;
      mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      draw(dt);
      if (!reduce) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onResize = () => { resize(); if (reduce) frame(performance.now()); };

    resize();
    if (reduce) frame(performance.now()); else raf = requestAnimationFrame(frame);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
