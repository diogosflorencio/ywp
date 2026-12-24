"use client";

import { useEffect, useState } from "react";
import { Evolucao, Funil as Forma, numero, parte, Sankey } from "@/components/Funil";
import { usePainel } from "@/components/Painel";
import Fonte from "@/components/Fonte";
import { api } from "@/lib/api";
import { sistemas } from "@/lib/empresa";
import { corDe } from "@/lib/cores";
import { diaAntes, FORA_DO_FUNIL, nomeDaOrigem, depoisDoClique, separarPelaContagem, type Funil, type LinhaFunil } from "@/lib/funil";

// cor fixa por origem (conferida para fundo escuro e daltonismo)
const CORES_ORIGEM: Record<string, string> = {
  google: "#3987e5",
  anuncio_google: "#d95926",
  instagram: "#199e70",
  anuncio_meta: "#c98500",
  direto: "#d55181",
  outros: "#008300",
};
const corDaOrigem = (o: string) => CORES_ORIGEM[o] ?? "#8a8a99";
const nomeCurto = (o: string) => nomeDaOrigem(o).replace("Anúncio no Instagram ou Facebook", "Anúncio Meta");
const soma = (linhas: LinhaFunil[]) => linhas.reduce((a, l) => a + l.quantidade, 0);
const diaMes = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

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
  // -1 é ontem: o único período que não termina hoje
  const ate = periodo < 0 ? diaAntes(funil.hoje, 1) : funil.hoje;
  const desde = periodo < 0 ? ate : periodo ? diaAntes(funil.hoje, periodo - 1) : (doSistema[0]?.dia ?? funil.hoje);
  const noPeriodo = doSistema.filter((l) => l.dia >= desde && l.dia <= ate);
  const filtradas = origem ? noPeriodo.filter((l) => l.origem === origem) : noPeriodo;
  const { inicio, comparaveis, antes } = separarPelaContagem(filtradas, doSistema);
  const desdeContagem = separarPelaContagem(noPeriodo, doSistema).comparaveis;
  const etapas = (funil.etapas[sistema] ?? []).filter((e) => !FORA_DO_FUNIL.includes(e.chave));
  const totais = etapas.map((e) => ({ ...e, total: soma(comparaveis.filter((l) => l.etapa === e.chave)) }));
  // o que é de antes da contagem de visitas aparece à parte
  const anteriores = etapas.map((e) => ({ nome: e.nome, total: soma(antes.filter((l) => l.etapa === e.chave)) })).filter((e) => e.total > 0);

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

  // a evolução começa junto com a contagem; períodos longos são agrupados
  const primeiro = inicio && inicio > desde ? inicio : desde;
  const dias = Math.max(1, Math.round((Date.parse(ate) - Date.parse(primeiro)) / 86400_000) + 1);
  const tamanho = Math.max(1, Math.ceil(dias / 30));
  const grupos = Array.from({ length: Math.ceil(dias / tamanho) }, (_, i) => {
    const fim = diaAntes(ate, i * tamanho);
    return { inicio: diaAntes(fim, tamanho - 1), fim };
  }).reverse();

  const total = (chave: string) => totais.find((e) => e.chave === chave);
  const visitas = total("visita");
  const cliques = total("clique");
  const contas = total("conta");
  const assinaturas = total("assinatura");
  const podiaCriar = Math.max(0, (cliques?.total ?? 0) - (clique?.jaTinham ?? 0));
  // etapa maior que a anterior (conta criada fora do botão, por exemplo) não ganha porcentagem
  const taxa = (v: number, de: number, frase: string) => (de && v <= de ? `${parte(v, de)} ${frase}` : "no período");
  const resumo = [
    visitas && { nome: "Visitas", valor: visitas.total, nota: `desde ${diaMes(primeiro)}` },
    cliques && { nome: "Clicaram em entrar", valor: cliques.total, nota: taxa(cliques.total, visitas?.total ?? 0, "das visitas") },
    contas && { nome: "Contas novas", valor: contas.total, nota: taxa(contas.total, podiaCriar, "de quem podia criar") },
    assinaturas && { nome: "Assinaturas", valor: assinaturas.total, nota: taxa(assinaturas.total, contas?.total ?? 0, "das contas") },
  ].filter((r) => r !== undefined);

  const cor = corDe(sistema);
  const comOrigem = porOrigem.filter((o) => !origem || o.origem === origem);
  const maiorOrigem = Math.max(...comOrigem.map((o) => o.valores[0] ?? 0), 1);

  return (
    <>
      <div className="page-head">
        <div><h1>Funil</h1><p>Quantos chegam em cada sistema, de onde vêm e até onde vão.</p></div>
        {comDados.length > 0 && (
          <div className="filtros">
            <label className="filtro">Período
              <select className="input" value={periodo} onChange={(e) => setPeriodo(Number(e.target.value))}>
                <option value={1}>Hoje</option>
                <option value={-1}>Ontem</option>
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
          <div className="funil-topo">
            <div className="abas" role="group" aria-label="Sistema">
              {comDados.map((s) => (
                <button key={s.slug} type="button" className="btn" aria-pressed={s.slug === sistema} onClick={() => setEscolhido(s.slug)}>
                  <i className="ponto" style={{ background: corDe(s.slug) }} />{s.nome}
                </button>
              ))}
            </div>
            {inicio && <p className="funil-nota">Contando desde {dataCurta(inicio)}.{desde <= inicio && (periodo === 0 || periodo > 1) ? " 7, 30, 90 dias e Tudo ainda mostram os mesmos números." : ""}</p>}
          </div>

          <div className="kpis">
            {resumo.map((r) => (
              <div key={r.nome} className="card kpi">
                <div className="label">{r.nome}</div>
                <div className="value">{numero(r.valor)}</div>
                <div className="delta">{r.nota}</div>
              </div>
            ))}
          </div>

          <div className="card funil-card">
            <h3>Funil do {nome}</h3>
            <Forma cor={cor} etapas={totais} ramos={clique && clique.cliques > 0 ? { ...clique, motivos: falhas } : undefined} />
            {temClientes && <p className="funil-nota">Contas de clientes criadas no período, fora deste funil: {numero(clientes)}.</p>}
            {inicio && anteriores.length > 0 && (
              <p className="funil-nota">Antes de {dataCurta(inicio)}, neste período e fora das porcentagens: {anteriores.map((e) => `${e.nome}: ${numero(e.total)}`).join("; ")}.</p>
            )}
          </div>

          <div className="card funil-card">
            <h3>De onde vêm e até onde vão</h3>
            <Sankey
              etapas={totais}
              jaTinham={clique?.jaTinham}
              origens={comOrigem.map((o) => ({ chave: o.origem, nome: nomeCurto(o.origem), cor: corDaOrigem(o.origem), valores: o.valores }))}
            />
          </div>

          <div className="card funil-card">
            <h3>Dia a dia</h3>
            <div className="evolucoes">
              {etapas.map((e) => (
                <Evolucao
                  key={`${sistema}-${e.chave}-${periodo}`}
                  nome={e.nome}
                  cor={cor}
                  rotulos={grupos.map((g) => diaMes(g.fim))}
                  valores={grupos.map((g) => soma(filtradas.filter((l) => l.etapa === e.chave && l.dia >= g.inicio && l.dia <= g.fim)))}
                />
              ))}
            </div>
          </div>

          <div className="card table-wrap origem funil-card">
            <h3>Por origem</h3>
            <table className="t">
              <thead><tr><th>Origem</th>{etapas.map((e) => <th key={e.chave} className="num">{e.nome}</th>)}<th className="num">Do início ao fim</th></tr></thead>
              <tbody>
                {comOrigem.map((o) => (
                  <tr key={o.origem}>
                    <td>
                      <i className="ponto" style={{ background: corDaOrigem(o.origem) }} />{nomeDaOrigem(o.origem)}
                      <span className="origem-barra"><i style={{ width: `${((o.valores[0] ?? 0) / maiorOrigem) * 100}%`, background: corDaOrigem(o.origem) }} /></span>
                    </td>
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
        ["Contagens", "Cada sistema soma por dia, etapa e origem. Sem IP nem dado de pessoa. No Agenndo, quem recusa cookies entra nas somas, mas a conta criada não guarda a origem e aparece como sem registro."],
        ["Percentuais", "Comparam totais do período, desde o primeiro dia com visitas contadas. No clique o funil se divide: quem já tinha conta e entrou termina ali e não conta nas etapas seguintes. Quem visitou num dia e assinou em outro conta em cada data, então em períodos curtos a conta é aproximada."],
        ["Limites", "Contas e assinaturas vêm do banco e podem passar dos cliques (há telas que criam conta sem o botão). No Catallogo, visita é só a página inicial. Quando uma etapa fica maior que a anterior, a porcentagem não aparece."],
        ["Origem", "Vem do endereço de onde a pessoa chegou e dos parâmetros do link. Contas antigas aparecem como sem registro."],
        ["Aviso de login", "Aparece em todo o painel quando, entre ontem e hoje, há 10 ou mais cliques em entrar e menos de 30% viram entrada."],
      ]} />
    </>
  );
}
