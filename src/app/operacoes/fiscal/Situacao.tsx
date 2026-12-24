"use client";

import { reais } from "@/lib/format";
import { aplica, competencias, entradas, mesLocal, mesesDoSimples, naturezas, noSimples, obrigacoes, retroativo, riscos, totais, vencimento, obrigacaoDe, type Perfil } from "@/lib/fiscal";
import { Escolha, SeloBase, Texto, dataBR, emReais, enviar, mesBR, paraCentavos, useRascunho, type Aba } from "./comum";

/** Próximos vencimentos a partir de hoje, do que se aplica ou ainda está a confirmar. */
function proximos(perfil: Perfil, hoje: string) {
  const anterior = competencias({ ...perfil, abertura: `${Number(hoje.slice(0, 4)) - 1}-01-01` }, hoje).slice(-3);
  const candidatos = anterior.flatMap((c) => ["pgdas", "esocial", "dctfweb"].map((chave) => ({ chave, competencia: c })));
  candidatos.push({ chave: "defis", competencia: String(Number(hoje.slice(0, 4)) - 1) }, { chave: "defis", competencia: hoje.slice(0, 4) });
  return candidatos
    .map((x) => ({ ...x, vence: vencimento(x.chave, x.competencia)!, ob: obrigacaoDe(x.chave)! }))
    // folha e DCTFWeb só entram quando o cadastro diz que há pró-labore ou funcionário
    .filter((x) => x.vence >= hoje && ((x.chave !== "pgdas" && x.chave !== "defis") || noSimples(perfil, x.competencia)) && (x.chave === "pgdas" || x.chave === "defis" ? aplica(x.ob, perfil) !== "não" : aplica(x.ob, perfil) === "sim"))
    .sort((a, b) => a.vence.localeCompare(b.vence))
    .slice(0, 6);
}

export default function Situacao({ d, salvar }: Aba) {
  const p = d.perfil;
  const lista = entradas(d.pagamentos, d.lancamentos, d.regras, d.ajustes);
  const ano = d.hoje.slice(0, 4);
  const t = totais(lista.filter((e) => mesLocal(e.data).startsWith(ano)));
  const r = retroativo(lista, mesesDoSimples(p, d.hoje), d.hoje).filter((x) => x.atrasado);
  const soma = (f: (x: (typeof r)[number]) => number) => r.reduce((a, x) => a + f(x), 0);
  const custoFixo = d.custos.filter((c) => c.tipo === "obrigatório").reduce((a, c) => a + c.mensal, 0);
  const custoTotal = d.custos.reduce((a, c) => a + c.mensal, 0);
  const alertas = riscos({ perfil: p, registros: d.registros, entradas: lista, hoje: d.hoje });
  const prox = proximos(p, d.hoje);
  const sozinho = obrigacoes.filter((o) => o.sozinho === "sim").map((o) => o.nome);
  const comApoio = obrigacoes.filter((o) => o.sozinho !== "sim").map((o) => o.nome);
  const automatiza = obrigacoes.filter((o) => o.automacao !== "não").map((o) => `${o.nome} (${o.automacao})`);
  const faltaCadastro = !p.abertura || !p.natureza || p.simples === "desconhecido";

  const perguntas: [string, string][] = [
    ["O que preciso fazer?", faltaCadastro ? "Primeiro, completar o cadastro abaixo. Depois, consultar pendências no e-CAC e conferir o calendário." : `Acompanhar o calendário. ${alertas.length} pontos abertos em Riscos.`],
    ["Quando?", prox.length ? prox.map((x) => `${x.ob.nome} ${mesBR(x.competencia)}: ${dataBR(x.vence)}`).join(" · ") : "Nenhum vencimento próximo para o regime informado."],
    ["Quanto pode custar o atraso?", !r.length && p.simplesDesde ? "No Simples ainda não há competência vencida. O período anterior segue outro regime e não entra nesta conta." : `Se o CNPJ for do Simples e nada foi entregue: cerca de ${reais(soma((x) => x.a.total))} sem faturamento (cenário A) ou ${reais(soma((x) => x.b.total))} se as receitas forem do CNPJ (cenário B, 6%). É hipótese, não débito.`],
    ["O que acontece se eu não fizer?", "Multa por declaração, juros sobre guias, inscrição em dívida ativa e exclusão do Simples. Dívidas passam para o titular na baixa do CNPJ."],
    ["O que regularizar para trás?", r.length ? `${r.length} competências com prazo vencido desde ${mesBR(r[0]!.mes)}. A situação de cada uma é desconhecida até você conferir no portal.` : p.simplesDesde ? `Nada do Simples antes de ${dataBR(p.simplesDesde)}. Confira com o contador o regime que valia antes.` : "Nenhuma competência vencida no período conhecido."],
    ["O que faço sozinho?", `${sozinho.join(", ")}. Com apoio: ${comApoio.join(", ")}.`],
    ["O que dá para automatizar?", `${automatiza.join(", ")}. O painel já junta receitas, controla prazos e estima valores.`],
    ["O que exige contador?", "Balanço e demonstrações contábeis. Para o resto a lei não exige, mas a classificação das receitas do CPF vale a consulta."],
    ["Quanto custa manter, mesmo sem faturar?", `Obrigatório informado: ${reais(custoFixo)} por mês (${reais(custoFixo * 12)} por ano). Com opcionais: ${reais(custoTotal)} por mês. Edite os valores abaixo.`],
  ];

  return (
    <>
      <div className="kpis">
        <div className="card kpi"><div className="label">Recebido em {ano}</div><div className="value">{reais(t.receita)}</div><div className="delta">Receita bruta, já sem estornos</div></div>
        <div className="card kpi"><div className="label">Sem classificação</div><div className="value">{reais(t.semClasse)}</div><div className="delta">CPF ou CNPJ a decidir</div></div>
        <div className="card kpi"><div className="label">Faturamento do CNPJ</div><div className="value">{reais(t.pj)}</div><div className="delta">Só o que foi validado</div></div>
        <div className="card kpi"><div className="label">Riscos abertos</div><div className="value">{alertas.length}</div><div className="delta">{alertas.filter((a) => a.nivel === "confirmado").length} confirmados</div></div>
      </div>

      <div className="card bloco">
        <h3>Respostas rápidas</h3>
        <dl className="respostas">
          {perguntas.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}
        </dl>
        <p className="nota-rodape"><SeloBase base="fato" /> o que veio dos sistemas ou de documento. <SeloBase base="inferencia" /> conta feita pelo painel. <SeloBase base="decisao" /> o que alguém validou.</p>
      </div>

      <Cadastro key={JSON.stringify(p)} d={d} salvar={salvar} />
      <Custos key={JSON.stringify(d.custos)} d={d} salvar={salvar} />
    </>
  );
}

function Cadastro({ d, salvar }: Aba) {
  const sn = { desconhecido: "Não sei", sim: "Sim", nao: "Não" };
  const { v, set } = useRascunho({ ...d.perfil, proLabore: d.perfil.proLabore ? emReais(d.perfil.proLabore) : "" });
  return (
    <form className="card bloco" onSubmit={enviar(() => salvar("perfil", { ...v, proLabore: paraCentavos(v.proLabore) }))}>
      <h3>Cadastro fiscal da empresa</h3>
      <div className="campos">
        <Texto nome="CNPJ" valor={v.cnpj} mudar={set("cnpj")} />
        <Texto nome="Razão social" valor={v.razaoSocial} mudar={set("razaoSocial")} />
        <Texto nome="Natureza jurídica" valor={v.naturezaJuridica} mudar={set("naturezaJuridica")} />
        <Texto nome="Porte" valor={v.porte} mudar={set("porte")} />
        <Texto nome="Data de abertura" tipo="date" valor={v.abertura} mudar={set("abertura")} />
        <Escolha nome="Tipo do CNPJ" valor={v.natureza} opcoes={naturezas} mudar={set("natureza")} />
        <Texto nome="CNAE principal" valor={v.cnae} mudar={set("cnae")} dica="0000-0/00" />
        <Texto nome="CNAEs secundários" valor={v.cnaesSecundarios} mudar={set("cnaesSecundarios")} />
        <Texto nome="Inscrição municipal" valor={v.inscricaoMunicipal} mudar={set("inscricaoMunicipal")} />
        <Texto nome="Município" valor={v.municipio} mudar={set("municipio")} />
        <Texto nome="UF" valor={v.uf} mudar={set("uf")} />
        <Escolha nome="Optante do Simples" valor={v.simples} opcoes={sn} mudar={set("simples")} />
        <Texto nome="Optante desde" tipo="date" valor={v.simplesDesde} mudar={set("simplesDesde")} />
        <Escolha nome="Receita reconhecida por" valor={v.regimeReceita} opcoes={{ desconhecido: "Não sei", competencia: "Competência", caixa: "Caixa" }} mudar={set("regimeReceita")} />
        <Escolha nome="Conta bancária PJ" valor={v.contaPJ} opcoes={sn} mudar={set("contaPJ")} />
        <Escolha nome="Certificado e-CNPJ" valor={v.certificado} opcoes={sn} mudar={set("certificado")} />
        <Texto nome="Pró-labore mensal (R$)" valor={v.proLabore} mudar={set("proLabore")} dica="0,00" />
        <Escolha nome="Tem funcionários" valor={v.funcionarios} opcoes={sn} mudar={set("funcionarios")} />
        <Texto nome="Cartão CNPJ consultado em" tipo="date" valor={v.cartaoEm} mudar={set("cartaoEm")} />
      </div>
      <div className="acoes"><button className="btn btn-primary" type="submit">Salvar cadastro</button></div>
      <p className="nota-rodape">Os dados do CNPJ saem do Cartão CNPJ. Deixe em branco o que não souber. A opção pelo Simples aparece em Consulta Optantes, no Portal do Simples.</p>
    </form>
  );
}

function Custos({ d, salvar }: Aba) {
  const { v, trocar } = useRascunho({ itens: d.custos.map((c) => ({ ...c, texto: emReais(c.mensal) })) });
  return (
    <form className="card bloco table-wrap" onSubmit={enviar(() => salvar("custos", { custos: v.itens.map((c) => ({ ...c, mensal: paraCentavos(c.texto) ?? 0 })) }))}>
      <h3>Custo de manter o CNPJ</h3>
      <table className="t">
        <thead><tr><th>Item</th><th>Tipo</th><th className="num">Por mês (R$)</th></tr></thead>
        <tbody>
          {v.itens.map((c, i) => (
            <tr key={c.nome}>
              <td className="solto">{c.nome}<br /><small>{c.observacao}</small></td>
              <td>{c.tipo}</td>
              <td className="num"><input className="input curto" inputMode="decimal" aria-label={`Valor mensal de ${c.nome}`} value={c.texto} onChange={(e) => trocar({ itens: v.itens.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="nota-rodape">Custos de operação cadastrados em Custos neste mês: {reais(d.custosOperacionais)}. Não entram nesta lista.</p>
      <div className="acoes"><button className="btn btn-primary" type="submit">Salvar valores</button></div>
    </form>
  );
}
