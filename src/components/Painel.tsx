"use client";

// Carrega os números uma vez e divide entre as telas. Sem sessão, nada aparece.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { diaHora } from "@/lib/format";
import Link from "next/link";
import type { Alerta } from "@/lib/funil";
import { sistemas } from "@/lib/empresa";
import type { Painel } from "../../server/metricas";

export type Dados = Painel & {
  sincronizacoes: { sistema: string; quando: string; erro: string | null }[];
  conectados: string[];
  notasPendentes: number;
  custosAConfirmar: number;
  alertasFunil: Alerta[];
};

const Contexto = createContext<{ dados: Dados; recarregar: () => Promise<void> } | null>(null);

export function usePainel() {
  const c = useContext(Contexto);
  if (!c) throw new Error("usePainel fora do painel");
  return c;
}

const MEIA_HORA = 30 * 60_000;

export default function ProvedorPainel({ children }: { children: React.ReactNode }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [falha, setFalha] = useState("");
  const [atualizando, setAtualizando] = useState(false);
  const jaTentou = useRef(false);

  const recarregar = useCallback(async () => {
    try {
      setDados(await api<Dados>("painel"));
      setFalha("");
    } catch (e) {
      setFalha(e instanceof Error ? e.message : "Falha ao carregar.");
    }
  }, []);

  const atualizar = useCallback(async () => {
    setAtualizando(true);
    try {
      await api("sincronizar", { method: "POST" });
      await recarregar();
    } catch (e) {
      setFalha(e instanceof Error ? e.message : "Falha ao atualizar.");
    } finally {
      setAtualizando(false);
    }
  }, [recarregar]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  // dados velhos: busca de novo nos sistemas sem precisar pedir
  const ultima = dados?.sincronizacoes.map((s) => s.quando).sort()[0];
  useEffect(() => {
    if (!dados || jaTentou.current || !dados.conectados.length) return;
    if (!ultima || Date.now() - new Date(ultima).getTime() > MEIA_HORA) {
      jaTentou.current = true;
      void atualizar();
    }
  }, [dados, ultima, atualizar]);

  if (!dados) {
    return <p role="status" style={{ color: "var(--text-muted)" }}>{falha || "Carregando..."}</p>;
  }

  return (
    <Contexto.Provider value={{ dados, recarregar }}>
      <div className="barra-dados">
        <span>{ultima ? `Dados de ${diaHora(ultima)}` : "Ainda não houve atualização"}</span>
        <button type="button" className="btn btn-pequeno" onClick={() => void atualizar()} disabled={atualizando || !dados.conectados.length}>
          {atualizando ? "Atualizando..." : "Atualizar agora"}
        </button>
      </div>
      {falha && <div className="notice" role="alert">{falha}</div>}
      {!dados.conectados.length && <div className="notice">Nenhum sistema conectado. Configure as chaves CHAVE_CATALLOGO e CHAVE_AGENNDO.</div>}
      {dados.sincronizacoes.filter((s) => s.erro).map((s) => (
        <div key={s.sistema} className="notice">Não consegui atualizar {s.sistema}: {s.erro}. Os números dele são os da última vez que deu certo.</div>
      ))}
      {dados.alertasFunil.map((a) => (
        <div key={a.sistema} className="notice" role="alert">
          Login com problema no {sistemas.find((s) => s.slug === a.sistema)?.nome ?? a.sistema}: {a.cliques} cliques em entrar e {a.entradas} {a.entradas === 1 ? "entrada" : "entradas"} entre ontem e hoje. <Link href="/operacoes/funil/">Ver o funil</Link>
        </div>
      ))}
      {children}
    </Contexto.Provider>
  );
}
