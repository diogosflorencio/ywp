"use client";

import { useEffect, useState } from "react";
import { LineChart } from "@/components/Charts";
import { Funil as Forma, Sankey } from "@/components/Funil";
import { usePainel } from "@/components/Painel";
import Fonte from "@/components/Fonte";
import { api } from "@/lib/api";
import { sistemas } from "@/lib/empresa";
import { corDe } from "@/lib/cores";
import { pct } from "@/lib/format";
import { diaAntes, FORA_DO_FUNIL, nomeDaOrigem, depoisDoClique, separarPelaContagem, type Funil, type LinhaFunil } from "@/lib/funil";

const CORES = ["#b49cff", "#5fc9ff", "#6fe3b2", "#ffb454", "#ff7a8a", "#f59ad0", "#e6e08a", "#a8b0c0"];
const soma = (linhas: LinhaFunil[]) => linhas.reduce((a, l) => a + l.quantidade, 0);
const numero = (v: number) => v.toLocaleString("pt-BR");
const diaMes = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
const parte = (v: number, de: number) => (de ? pct(v / de, v / de < 0.1 ? 1 : 0) : "-");

export default function PaginaFunil() {
  const { dados } = usePainel();
  const [funil, setFunil] = useState<(Funil & { hoje: string }) | null>(null);
  const [falha, setFalha] = useState("");
  const [escolhido, setEscolhido] = useState("");
  const [periodo, setPeriodo] = useState(30);
  const [origem, setOrigem] = useState("");
  const ultima = dados.sincronizacoes.map((s) => s.quando).sort().at(-1);

  // busca de novo quando o painel traz dados novos dos sistemas
  useEffect(() => {
    api<Funil & { hoje: string }>("funil").then(setFunil, (e: Error) => setFalha(e.message));
  }, [ultima]);

  if (!funil) return <p role="status" style={{ color: "var(--text-muted)" }}>{falha || "Carregando..."}</p>;

  const comDados = sistemas.filter((s) => funil.etapas[s.slug]);
  const sistema = escolhido || comDados[0]?.slug || "";
  const nome = sistemas.find((s) => s.slug === sistema)?.nome;
  const doSistema = funil.linhas.filter((l) => l.sistema === sistema);
  const desde = periodo ? diaAntes(funil.hoje, periodo - 1) : (doSistema[0]?.dia ?? funil.hoje);
  const noPeriodo = doSistema.filter((l) => l.dia >= desde);
  const filtradas = origem ? noPeriodo.filter((l) => l.origem === origem) : noPeriodo;
  const { inicio, comparaveis, antes } = separarPelaContagem(filtradas, doSistema);
  const desdeContagem = separarPelaContagem(noPeriodo, doSistema).comparaveis;
  const etapas = (funil.etapas[sistema] ?? []).filter((e) => !FORA_DO_FUNIL.includes(e.chave));
  const totais = etapas.map((e) => ({ ...e, total: soma(comparaveis.filter((l) => l.etapa === e.chave)) }));
  // o que é de antes da contagem de visitas aparece à parte
  const anteriores = etapas.map((e) => ({ nome: e.nome, total: soma(antes.filter((l) => l.etapa === e.chave)) })).filter((e) => e.total > 0);
  const primeira = totais[0];
  const ultimaEtapa = totais.at(-1);

  const clique = depoisDoClique(filtradas, doSistema);
  const temClientes = doSistema.some((l) => l.etapa === "conta_cliente");
  // métrica à parte: tem histórico próprio e não depende das visitas
  const clientes = soma(filtradas.filter((l) => l.etapa === "conta_cliente"));
  const dataCurta = (d: string) => `${diaMes(d)}/${d.slice(0, 4)}`;

  const falhas = Object.entries(
    comparaveis.filter((l) => l.etapa === "falha").reduce<Record<string, number>>((m, l) => ({ ...m, [l.motivo || "Sem motivo"]: (m[l.motivo || "Sem motivo"] ?? 0) + l.quantidade }), {})
  ).sort((a, b) => b[1] - a[1]);

  const porOrigem = [...new Set(desdeContagem.map((l) => l.origem))]
    .map((o) => ({ origem: o, valores: etapas.map((e) => soma(desdeContagem.filter((l) => l.origem === o && l.etapa === e.chave))) }))
    .sort((a, b) => b.valores.reduce((x, y) => x + y, 0) - a.valores.reduce((x, y) => x + y, 0));

  // no máximo dez pontos no gráfico: períodos longos são agrupados
  const dias = Math.round((Date.parse(funil.hoje) - Date.parse(desde)) / 86400_000) + 1;
  const tamanho = Math.max(1, Math.ceil(dias / 10));
  const grupos = Array.from({ length: Math.ceil(dias / tamanho) }, (_, i) => {
    const fim = diaAntes(funil.hoje, i * tamanho);
    return { inicio: diaAntes(fim, tamanho - 1), fim };
  }).reverse();
  const series = etapas.map((e, i) => ({
    nome: e.nome,
    cor: CORES[i % CORES.length]!,
    data: grupos.map((g) => soma(filtradas.filter((l) => l.etapa === e.chave && l.dia >= g.inicio && l.dia <= g.fim))),
  }));

  return (
    <>
      <div className="page-head">
        <div><h1>Funil</h1><p>Quantos chegam em cada sistema, de onde vêm e até onde vão.</p></div>
        {comDados.length > 0 && (
          <div className="filtros">
            <label className="filtro">Período
              <select className="input" value={periodo} onChange={(e) => setPeriodo(Number(e.target.value))}>
                <option value={7}>Últimos 7 dias</option>
                <option value={30}>Últimos 30 dias</option>
                <option value={90}>Últimos 90 dias</option>
                <option value={0}>Tudo</option>
              </select>
            </label>
            <label className="filtro">Origem
              <select className="input" value={origem} onChange={(e) => setOrigem(e.target.value)}>
                <option value="">Todas</option>
                {[...new Set(doSistema.map((l) => l.origem))].map((o) => <option key={o} value={o}>{nomeDaOrigem(o)}</option>)}
              </select>
            </label>
          </div>
        )}
      </div>

      {Object.entries(funil.erros).map(([s, e]) => <div key={s} className="notice">Não consegui ler o funil do {sistemas.find((x) => x.slug === s)?.nome ?? s}: {e}.</div>)}

      {!comDados.length ? (
        <div className="card">
          <h3>Nenhum sistema enviou o funil ainda</h3>
          <p style={{ color: "var(--text-muted)" }}>Os números aparecem aqui quando o Catallogo ou o Agenndo publicar a rota /api/ywp/funil. A busca usa a mesma chave já configurada.</p>
        </div>
      ) : (
        <>
          <div className="abas" role="group" aria-label="Sistema">
            {comDados.map((s) => (
              <button key={s.slug} type="button" className="btn" aria-pressed={s.slug === sistema} onClick={() => setEscolhido(s.slug)}>
                <i className="ponto" style={{ background: corDe(s.slug) }} />{s.nome}
              </button>
            ))}
          </div>

          <div className="card funil">
            <h3>Do primeiro acesso ao fim, no {nome}</h3>
            {inicio && <p className="funil-desde">Contando desde {dataCurta(inicio)}.{desde <= inicio && periodo > 0 ? " Os períodos que começam antes disso mostram os mesmos dias." : ""}</p>}
            <Forma etapas={totais.map((e, i) => ({ ...e, cor: CORES[i % CORES.length]! }))} />
            {primeira && ultimaEtapa && totais.length > 1 && (
              <p className="funil-resumo">De cada 100 em &quot;{primeira.nome}&quot;, {primeira.total ? ((ultimaEtapa.total / primeira.total) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : 0} chegam em &quot;{ultimaEtapa.nome}&quot;.</p>
            )}
            {inicio && anteriores.length > 0 && (
              <p className="funil-resumo">Antes de {dataCurta(inicio)}, neste período e fora das porcentagens: {anteriores.map((e) => `${e.nome}: ${numero(e.total)}`).join("; ")}.</p>
            )}
          </div>

          {clique && clique.cliques > 0 && (
            <div className="card table-wrap clique" style={{ marginBottom: 14 }}>
              <h3>O que aconteceu com quem clicou em entrar</h3>
              <table className="t">
                <tbody>
                  <tr><td><strong>Clicaram</strong></td><td className="num"><strong>{numero(clique.cliques)}</strong></td><td className="num" /></tr>
                  <tr><td><strong>Entraram</strong></td><td className="num"><strong>{numero(clique.entrou)}</strong></td><td className="num">{parte(clique.entrou, clique.cliques)}</td></tr>
                  {clique.partes.map((p) => <tr key={p.nome}><td className="sub">{p.nome}</td><td className="num">{numero(p.total)}</td><td className="num">{parte(p.total, clique.cliques)}</td></tr>)}
                  <tr><td><strong>Não entraram</strong></td><td className="num"><strong>{numero(clique.naoEntrou)}</strong></td><td className="num">{parte(clique.naoEntrou, clique.cliques)}</td></tr>
                  {falhas.map(([m, v]) => <tr key={m}><td className="sub">Falha: {m}</td><td className="num">{numero(v)}</td><td className="num" /></tr>)}
                </tbody>
              </table>
              <p className="funil-resumo">Cliques contados desde {dataCurta(clique.inicio)}. Quem não entrou pode ter desistido sem falha registrada.</p>
            </div>
          )}

          {temClientes && (
            <div className="card kpi" style={{ marginBottom: 14 }}>
              <div className="label">Contas de clientes criadas no período</div>
              <div className="value">{numero(clientes)}</div>
              <div className="delta">Métrica à parte, fora do funil de quem assina.</div>
            </div>
          )}

          <div className="card" style={{ marginBottom: 14 }}>
            <h3>De onde vêm e onde param</h3>
            <Sankey
              etapas={totais.map((e, i) => ({ ...e, cor: CORES[i % CORES.length]! }))}
              origens={porOrigem.filter((o) => !origem || o.origem === origem).map((o) => ({ chave: o.origem, nome: nomeDaOrigem(o.origem).replace("Anúncio no Instagram ou Facebook", "Anúncio Meta"), total: o.valores[0] ?? 0 }))}
            />
          </div>

          <div className="card" style={{ marginBottom: 14 }}>
            <h3>Ao longo do tempo</h3>
            <LineChart unidade="n" labels={grupos.map((g) => diaMes(g.fim))} series={series} />
          </div>

          <div className="card table-wrap origem" style={{ marginBottom: 14 }}>
            <h3>Por origem</h3>
            <table className="t">
              <thead><tr><th>Origem</th>{etapas.map((e) => <th key={e.chave} className="num">{e.nome}</th>)}<th className="num">Do início ao fim</th></tr></thead>
              <tbody>
                {porOrigem.map((o) => (
                  <tr key={o.origem}>
                    <td>{nomeDaOrigem(o.origem)}</td>
                    {o.valores.map((v, i) => <td key={etapas[i]!.chave} className="num">{numero(v)}</td>)}
                    <td className="num"><strong>{parte(o.valores.at(-1) ?? 0, o.valores[0] ?? 0)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Fonte itens={[
        ["Contagens", "Cada sistema soma por dia, etapa e origem. Sem IP nem dado de pessoa. No Agenndo, quem recusa cookies não entra na contagem, então as visitas dele saem menores que o real."],
        ["Percentuais", "Comparam totais do período, desde o primeiro dia com visitas contadas. Cliques incluem quem já tinha conta. Quem visitou num dia e assinou em outro conta em cada data, então em períodos curtos a conta é aproximada."],
        ["Origem", "Vem do endereço de onde a pessoa chegou e dos parâmetros do link. Contas antigas aparecem como sem registro."],
        ["Aviso de login", "Aparece em todo o painel quando, entre ontem e hoje, há 10 ou mais cliques em entrar e menos de 30% viram entrada."],
      ]} />
    </>
  );
}
