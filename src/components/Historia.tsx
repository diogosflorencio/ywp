"use client";
// Trajetória e valores, com o que tiver sido editado no painel.
import Reveal from "./Reveal";
import { trajetoria, valores } from "@/lib/historia";
import { textoDe } from "@/lib/site";
import { useSite } from "@/lib/useSite";

export default function Historia() {
  const site = useSite();
  return (
    <>
      <ol className="linha">
        {trajetoria.map((t, i) => (
          <li key={t.ano}>
            <Reveal delay={i * 60}>
              <span className="ano">{t.ano}</span>
              <h3>{textoDe(site, `trajetoria.${i}.titulo`)}</h3>
              <p>{textoDe(site, `trajetoria.${i}.texto`)}</p>
            </Reveal>
          </li>
        ))}
      </ol>
      <div className="valores">
        {valores.map((v, i) => (
          <div key={v.titulo}>
            <h3>{textoDe(site, `valores.${i}.titulo`)}</h3>
            <p>{textoDe(site, `valores.${i}.texto`)}</p>
          </div>
        ))}
      </div>
    </>
  );
}
