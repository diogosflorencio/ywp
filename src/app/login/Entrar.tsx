"use client";

import { useEffect, useRef, useState } from "react";

type Google = {
  accounts: {
    id: {
      initialize(opcoes: { client_id: string; callback: (r: { credential: string }) => void }): void;
      renderButton(alvo: HTMLElement, opcoes: Record<string, unknown>): void;
    };
  };
};

export default function Entrar() {
  const botao = useRef<HTMLDivElement>(null);
  const [aviso, setAviso] = useState("Carregando...");

  useEffect(() => {
    let vivo = true;
    const entrar = async (credential: string) => {
      setAviso("Entrando...");
      const res = await fetch("/api/auth/google", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ credential }) });
      if (res.ok) return window.location.assign("/operacoes/");
      setAviso(((await res.json().catch(() => ({}))) as { erro?: string }).erro ?? "Não deu para entrar.");
    };

    async function preparar() {
      // já logado: segue direto
      if ((await fetch("/api/auth/eu")).ok) return window.location.assign("/operacoes/");
      const config = (await (await fetch("/api/auth/config")).json()) as { configurado: boolean; clientId: string };
      if (!vivo) return;
      if (!config.configurado) return setAviso("Login ainda não configurado no servidor.");

      const montar = () => {
        const google = (window as unknown as { google?: Google }).google;
        if (!vivo || !google || !botao.current) return;
        google.accounts.id.initialize({ client_id: config.clientId, callback: (r) => void entrar(r.credential) });
        google.accounts.id.renderButton(botao.current, { theme: "filled_black", size: "large", text: "signin_with", locale: "pt-BR", width: 300 });
        setAviso("");
      };
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = montar;
      script.onerror = () => setAviso("Não consegui carregar o login do Google.");
      document.head.appendChild(script);
    }

    preparar().catch(() => vivo && setAviso("O servidor do painel não respondeu."));
    return () => {
      vivo = false;
    };
  }, []);

  return (
    <>
      <div ref={botao} />
      {aviso && <p role="status" style={{ marginTop: 14, fontSize: 14, color: "var(--text-muted)" }}>{aviso}</p>}
      <p style={{ marginTop: 14, fontSize: 13, color: "var(--text-muted)" }}>Só a conta operadora entra.</p>
    </>
  );
}
