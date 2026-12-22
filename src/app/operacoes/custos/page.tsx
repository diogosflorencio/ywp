"use client";

import { useCallback, useEffect, useState } from "react";
import { Donut, RankBars } from "@/components/Charts";
import { usePainel } from "@/components/Painel";
import { api } from "@/lib/api";
import { brl, mesCurto, reais } from "@/lib/format";
import { custoNoMes } from "../../../../server/metricas";
import type { Custo } from "../../../../server/tipos";

const CORES = ["#b49cff", "#ffb454", "#5fc9ff", "#ff7a8a", "#6fe3b2"];
const PERIODOS = { mensal: "Todo mês", anual: "Uma vez por ano", unico: "Uma vez só" } as const;
const mesHoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }).slice(0, 7);
const vazio = () => ({ id: 0, nome: "", categoria: "Infraestrutura", valor: "", periodo: "mensal", inicio: mesHoje(), fim: "" });

export default function Custos() {
  const { recarregar } = usePainel();
  const [custos, setCustos] = useState<Custo[] | null>(null);
  const [form, setForm] = useState(vazio);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => setCustos((await api<{ custos: Custo[] }>("custos")).custos), []);
  useEffect(() => {
    carregar().catch((e) => setErro(e.message));
  }, [carregar]);

  async function agir(fazer: () => Promise<unknown>) {
    setErro("");
    try {
      await fazer();
      await carregar();
      await recarregar();
      return true;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não deu certo.");
      return false;
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const valor = Math.round(Number(String(form.valor).replace(/\./g, "").replace(",", ".")) * 100);
    if (await agir(() => api("custos", { method: "POST", body: { ...form, id: form.id || undefined, valor, fim: form.fim || null } }))) setForm(vazio());
  }

  const mes = mesHoje();
  const noMes = (custos ?? []).map((c) => ({ ...c, mensal: custoNoMes(c, mes) / 100 }));
  const total = noMes.reduce((a, c) => a + c.mensal, 0);
  const categorias = [...new Set(noMes.map((c) => c.categoria))]
    .map((nome) => ({ nome, valor: noMes.filter((c) => c.categoria === nome).reduce((a, c) => a + c.mensal, 0) }))
    .filter((c) => c.valor > 0)
    .sort((a, b) => b.valor - a.valor)
    .map((c, i) => ({ ...c, cor: CORES[i % CORES.length]! }));
  const campo = (k: keyof ReturnType<typeof vazio>) => ({
    id: `custo-${k}`,
    className: "input",
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }),
  });

  return (
    <>
      <div className="page-head">
        <div><h1>Custos</h1><p>Tudo o que a empresa paga, convertido para valor mensal.</p></div>
      </div>

      <div className="kpis">
        <div className="card kpi"><div className="label">Neste mês</div><div className="value">{brl(total)}</div></div>
        <div className="card kpi"><div className="label">Em um ano, nesse ritmo</div><div className="value">{brl(noMes.filter((c) => c.periodo !== "unico").reduce((a, c) => a + c.mensal, 0) * 12)}</div></div>
        <div className="card kpi"><div className="label">Maior categoria</div><div className="value">{categorias[0]?.nome ?? "-"}</div></div>
        <div className="card kpi"><div className="label">Itens cadastrados</div><div className="value">{custos?.length ?? "-"}</div></div>
      </div>

      {categorias.length > 0 && (
        <div className="grid-2">
          <div className="card"><h3>Peso de cada item no mês</h3><RankBars format={brl} items={noMes.filter((c) => c.mensal > 0).sort((a, b) => b.mensal - a.mensal).map((c) => ({ nome: c.nome, valor: c.mensal, cor: categorias.find((x) => x.nome === c.categoria)?.cor }))} /></div>
          <div className="card"><h3>Por categoria</h3><Donut parts={categorias} /></div>
        </div>
      )}

      <form className="card form-custo" onSubmit={salvar}>
        <h3>{form.id ? "Editar custo" : "Novo custo"}</h3>
        <div className="campos">
          <div className="field"><label htmlFor="custo-nome">Nome</label><input {...campo("nome")} required placeholder="Supabase" /></div>
          <div className="field"><label htmlFor="custo-categoria">Categoria</label><input {...campo("categoria")} required list="categorias" /></div>
          <div className="field"><label htmlFor="custo-valor">Valor (R$)</label><input {...campo("valor")} required inputMode="decimal" placeholder="138,00" /></div>
          <div className="field"><label htmlFor="custo-periodo">Frequência</label><select {...campo("periodo")}>{Object.entries(PERIODOS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>
          <div className="field"><label htmlFor="custo-inicio">Começou em</label><input {...campo("inicio")} type="month" required /></div>
          <div className="field"><label htmlFor="custo-fim">Parou em (se parou)</label><input {...campo("fim")} type="month" /></div>
        </div>
        <datalist id="categorias">{["Infraestrutura", "Domínios", "Ferramentas", "Serviços", "Marketing", "Impostos fixos"].map((c) => <option key={c} value={c} />)}</datalist>
        {erro && <div className="notice" role="alert">{erro}</div>}
        <div className="acoes">
          <button className="btn btn-primary" type="submit">{form.id ? "Salvar" : "Adicionar"}</button>
          {form.id ? <button className="btn" type="button" onClick={() => setForm(vazio())}>Cancelar</button> : null}
        </div>
      </form>

      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Item</th><th>Categoria</th><th>Frequência</th><th>Desde</th><th className="num">Valor</th><th className="num">Neste mês</th><th>Ações</th></tr></thead>
          <tbody>
            {noMes.map((c) => (
              <tr key={c.id}>
                <td>{c.nome}</td><td>{c.categoria}</td><td>{PERIODOS[c.periodo]}</td>
                <td>{mesCurto(c.inicio)}{c.fim ? ` até ${mesCurto(c.fim)}` : ""}</td>
                <td className="num">{reais(c.valor)}</td><td className="num">{brl(c.mensal)}</td>
                <td className="acoes">
                  <button type="button" className="btn btn-pequeno" onClick={() => setForm({ id: c.id, nome: c.nome, categoria: c.categoria, valor: (c.valor / 100).toFixed(2).replace(".", ","), periodo: c.periodo, inicio: c.inicio, fim: c.fim ?? "" })}>Editar</button>
                  <button type="button" className="btn btn-pequeno" onClick={() => window.confirm(`Apagar "${c.nome}"? O histórico dele some dos meses anteriores. Se só parou de pagar, edite e preencha "Parou em".`) && agir(() => api(`custos/${c.id}`, { method: "DELETE" }))}>Apagar</button>
                </td>
              </tr>
            ))}
            {custos && !custos.length && <tr><td colSpan={7}>Nenhum custo cadastrado. Sem eles, a sobra aparece maior do que é.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
