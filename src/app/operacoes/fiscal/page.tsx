"use client";

import { useEffect, useState } from "react";
import { usePainel } from "@/components/Painel";
import Fonte from "@/components/Fonte";
import { api } from "@/lib/api";
import type { CentralFiscal } from "@/lib/fiscal";
import { buscarCentral, type Salvar } from "./comum";
import Plano from "./Plano";
import Situacao from "./Situacao";
import { Calendario, Retroativo } from "./Prazos";
import Receitas from "./Receitas";
import { Contador, Obrigacoes, Relatorio, Riscos, Simulador } from "./Outras";

const abas = { "Passo a passo": Plano, Situação: Situacao, Calendário: Calendario, Retroativo, Receitas, Simulador, Obrigações: Obrigacoes, "Perguntas ao contador": Contador, Riscos, Relatório: Relatorio };
type Nome = keyof typeof abas;

export default function Fiscal() {
  const { dados } = usePainel();
  const [d, setD] = useState<CentralFiscal | null>(null);
  const [aba, setAba] = useState<Nome>("Passo a passo");
  const [aviso, setAviso] = useState("");
  const ultima = dados.sincronizacoes.map((s) => s.quando).sort().at(-1);

  useEffect(() => {
    buscarCentral().then(setD, (e: Error) => setAviso(e.message));
  }, [ultima]);

  const salvar: Salvar = async (acao, corpo) => {
    try {
      setD(await api<CentralFiscal>(`fiscal/${acao}`, { method: "POST", body: corpo }));
      setAviso("Salvo.");
      return true;
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
      return false;
    }
  };

  if (!d) return <p role="status" style={{ color: "var(--text-muted)" }}>{aviso || "Carregando..."}</p>;
  const Tela = abas[aba];

  return (
    <>
      <div className="page-head sem-impressao">
        <div><h1>Central fiscal</h1><p>O que fazer, quando, quanto pode custar e o que ainda depende de validação. O painel organiza, não decide imposto.</p></div>
      </div>
      <div className="abas bloco sem-impressao" role="group" aria-label="Seções">
        {(Object.keys(abas) as Nome[]).map((n) => (
          <button key={n} type="button" className="btn" aria-pressed={n === aba} onClick={() => { setAba(n); setAviso(""); }}>{n}</button>
        ))}
      </div>
      {aviso && <div role="status" className="aviso-fiscal sem-impressao">{aviso}<button type="button" className="btn btn-pequeno" onClick={() => setAviso("")}>Fechar</button></div>}
      <Tela d={d} salvar={salvar} />
      <Fonte itens={[
        ["Receitas", "Pagamentos que o painel já busca dos sistemas, mais o que você lançar aqui. Nada é copiado nem alterado."],
        ["Regras e datas", "Cada obrigação mostra a fonte e se o texto oficial já foi conferido. Os vencimentos contam feriados nacionais, não os do município."],
        ["Multas e impostos", "Estimativas. Débito confirmado é o que você marcar com base em documento."],
        ["O que o painel não faz", "Não transmite declaração, não emite nota por aqui, não paga guia e não marca nada como cumprido sozinho."],
      ]} />
    </>
  );
}
