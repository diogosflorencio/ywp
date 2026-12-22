"use client";

import { useState } from "react";
import Calculadora from "./Calculadora";
import { usePainel } from "@/components/Painel";
import { api } from "@/lib/api";
import { mesCurto, pct, reais } from "@/lib/format";

export default function Impostos() {
  const { dados: d, recarregar } = usePainel();
  const [aliquota, setAliquota] = useState(String(d.impostos.aliquota));
  const [limite, setLimite] = useState(String(d.impostos.limiteAnual / 100));
  const [aviso, setAviso] = useState("");

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("config", { method: "POST", body: { aliquota: Number(aliquota.replace(",", ".")), limiteAnual: Math.round(Number(limite) * 100) } });
      await recarregar();
      setAviso("Salvo. O painel já usa esses valores.");
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Não deu certo.");
    }
  }

  const ult = d.porMes.slice(-6);

  return (
    <>
      <div className="page-head">
        <div><h1>Impostos</h1><p>Quanto separar, quanto falta para o limite do ano e a comparação entre cenários.</p></div>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Separar deste mês</div><div className="value">{reais(d.impostos.doMes)}</div><div className="delta">{d.impostos.aliquota.toLocaleString("pt-BR")}% de {reais(d.mes.receita)}</div></div>
        <div className="card kpi"><div className="label">Faturado no ano</div><div className="value">{reais(d.impostos.noAno)}</div><div className="delta">{pct(d.impostos.usoDoLimite, 1)} do limite</div></div>
        <div className="card kpi"><div className="label">Faturado em 12 meses</div><div className="value">{reais(d.impostos.ultimos12)}</div></div>
        <div className="card kpi"><div className="label">Ainda cabe no ano</div><div className="value">{reais(Math.max(0, d.impostos.limiteAnual - d.impostos.noAno))}</div></div>
      </div>

      <form className="card form-custo" onSubmit={salvar}>
        <h3>Valores usados no painel</h3>
        <div className="campos">
          <div className="field"><label htmlFor="aliquota">Alíquota sobre a receita (%)</label><input id="aliquota" className="input" inputMode="decimal" value={aliquota} onChange={(e) => setAliquota(e.target.value)} /></div>
          <div className="field"><label htmlFor="limite">Limite anual do enquadramento (R$)</label><input id="limite" className="input" type="number" min={1} value={limite} onChange={(e) => setLimite(e.target.value)} /></div>
        </div>
        {aviso && <p role="status" style={{ marginBottom: 10 }}>{aviso}</p>}
        <div className="acoes"><button className="btn btn-primary" type="submit">Salvar</button></div>
      </form>

      <Calculadora
        meses={ult.map((m) => mesCurto(m.mes))}
        historico={ult.map((m) => m.receita / 100)}
        receitaInicial={d.mes.receita / 100}
        acumulado={d.impostos.noAno / 100}
        limiteInicial={d.impostos.limiteAnual / 100}
        custos={d.custos.mensal / 100}
        taxas={d.mes.taxas / 100}
      />
    </>
  );
}
