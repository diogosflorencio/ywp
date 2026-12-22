"use client";
import { useEffect, useState } from "react";
import { limparSite, padrao, type Site } from "./site";

let pedido: Promise<Site> | null = null;
const buscar = () =>
  (pedido ??= fetch("/api/site")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => (d ? limparSite(d) : padrao))
    .catch(() => padrao));

/** Começa com o padrão (que já vem no HTML) e troca pelo salvo no painel. */
export function useSite(): Site {
  const [site, setSite] = useState<Site>(padrao);
  useEffect(() => {
    let vivo = true;
    void buscar().then((s) => vivo && setSite(s));
    return () => {
      vivo = false;
    };
  }, []);
  return site;
}
