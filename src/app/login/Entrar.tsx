"use client";

import { useEffect, useRef, useState } from "react";

type Google = {
  accounts: {
    id: {
      initialize(opcoes: { client_id: string; ux_mode: "redirect"; login_uri: string }): void;
      renderButton(alvo: HTMLElement, opcoes: Record<string, unknown>): void;
    };
  };
};

const ERROS: Record<string, string> = {
  conta: "Essa conta não tem acesso.",
  tente: "O login expirou. Tente de novo.",
  config: "Login ainda não configurado no servidor.",
};
// o botão só aparece depois de alguns toques no título; quem protege de verdade é o servidor
const TOQUES = 5;

export default function Entrar() {
  const botao = useRef<HTMLDivElement>(null);
  const [toques, setToques] = useState(0);
  const [aviso, setAviso] = useState("");
  const aberto = toques >= TOQUES;

  useEffect(() => {
    const erro = new URLSearchParams(window.location.search).get("erro");
    if (erro) {
      setAviso(ERROS[erro] ?? "Não deu para entrar.");
      setToques(TOQUES);
      return;
    }
    // já logado: segue direto
    fetch("/api/auth/eu").then((r) => r.ok && window.location.assign("/operacoes/")).catch(() => {});
  }, []);

  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    async function preparar() {
      const config = (await (await fetch("/api/auth/config")).json()) as { configurado: boolean; clientId: string };
      if (!vivo) return;
      if (!config.configurado) return setAviso(ERROS.config!);
      const montar = () => {
        const google = (window as unknown as { google?: Google }).google;
        if (!vivo || !google || !botao.current) return;
        google.accounts.id.initialize({ client_id: config.clientId, ux_mode: "redirect", login_uri: `${window.location.origin}/api/auth/google/retorno` });
        google.accounts.id.renderButton(botao.current, { theme: "filled_black", size: "large", text: "signin_with", locale: "pt-BR", width: 300 });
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
  }, [aberto]);

  return (
    <>
      <h1 className="login-titulo" onClick={() => setToques((n) => n + 1)}>Acesso interno</h1>
      {aberto && <div ref={botao} className="login-google" />}
      {aviso && <p role="status" style={{ marginTop: 14, fontSize: 14, color: "var(--text-muted)" }}>{aviso}</p>}
    </>
  );
}
