"use client";

// Simulador, obrigações, perguntas ao contador, riscos e relatório.
import { useState } from "react";
import Link from "next/link";
import { pct, reais } from "@/lib/format";
import {
  aplica, classes, competencias, entradas, mesLocal, mudancas, noSimples, obrigacoes, obrigacaoDe, retroativo, riscos, simular, situacoesVistas, situacaoVista, titulares, totais, vencimento,
  type Cenario, type Pergunta,
} from "@/lib/fiscal";
import { Campo, Comprovantes, Escolha, Texto, dataBR, enviar, mesBR, paraCentavos, produto, useRascunho, type Aba } from "./comum";

export function Simulador({ d }: Aba) {
  const lista = entradas(d.pagamentos, d.lancamentos, d.regras, d.ajustes);
  const ultimos = competencias({ ...d.perfil, abertura: "" }, d.hoje).slice(-4, -1);
  const doPeriodo = totais(lista.filter((e) => ultimos.includes(mesLocal(e.data))));
  const media = (v: number) => (ultimos.length ? (v / ultimos.length / 100).toFixed(2).replace(".", ",") : "0");
  const custoFixo = d.custos.reduce((a, c) => a + c.mensal, 0);
  const { v, set } = useRascunho({
    receita: media(doPeriodo.bruto), estornos: media(doPeriodo.estornos), taxas: media(doPeriodo.taxas),
    despesas: (d.custosOperacionais / 100).toFixed(2).replace(".", ","),
    proLabore: (d.perfil.proLabore / 100).toFixed(2).replace(".", ","),
    custosCNPJ: (custoFixo / 100).toFixed(2).replace(".", ","),
    aliquotaCPF: "0",
  });
  const n = (s: string) => paraCentavos(s) || 0;
  const base: Omit<Cenario, "regime"> = { receita: n(v.receita), estornos: n(v.estornos), taxas: n(v.taxas), despesas: n(v.despesas), proLabore: n(v.proLabore), custosCNPJ: n(v.custosCNPJ), aliquotaCPF: Number(v.aliquotaCPF.replace(",", ".")) || 0 };
  const cenarios = [
    { nome: "Sem faturamento", s: simular({ ...base, receita: 0, estornos: 0, taxas: 0, regime: "fator" }) },
    { nome: "Anexo III", s: simular({ ...base, regime: "III" }) },
    { nome: "Anexo V", s: simular({ ...base, regime: "V" }) },
    { nome: "Pelo Fator R", s: simular({ ...base, regime: "fator" }) },
    { nome: "No CPF", s: simular({ ...base, regime: "cpf" }) },
  ];
  const linhas: [string, (s: ReturnType<typeof simular>) => string][] = [
    ["Faturamento bruto menos estornos (base)", (s) => reais(s.base)],
    ["Taxas dos gateways", (s) => reais(s.base ? base.taxas : 0)],
    ["Receita líquida recebida", (s) => reais(s.recebido)],
    ["Despesas operacionais", () => reais(base.despesas)],
    ["Lucro antes dos tributos", (s) => reais(s.lucro)],
    ["Anexo aplicado", (s) => (s.anexo === "cpf" ? "Pessoa física" : s.anexo)],
    ["Alíquota nominal", (s) => pct(s.nominal / 100, 2)],
    ["Alíquota efetiva", (s) => pct(s.efetiva / 100, 2)],
    ["Imposto estimado", (s) => reais(s.imposto)],
    ["INSS sobre pró-labore (11%)", (s) => reais(s.inss)],
    ["Custos de manter o CNPJ", (s) => reais(s.fixos)],
    ["Resultado no mês", (s) => reais(s.resultado)],
    ["Resultado em 12 meses", (s) => reais(s.resultado * 12)],
  ];
  return (
    <>
      <div className="notice">Valores simulados. Não são apuração oficial. O ponto de partida é a média dos três últimos meses fechados.</div>
      <div className="card bloco">
        <h3>Premissas do mês</h3>
        <div className="campos">
          <Texto nome="Faturamento bruto (R$)" valor={v.receita} mudar={set("receita")} />
          <Texto nome="Estornos e descontos (R$)" valor={v.estornos} mudar={set("estornos")} />
          <Texto nome="Taxas dos gateways (R$)" valor={v.taxas} mudar={set("taxas")} />
          <Texto nome="Despesas (R$)" valor={v.despesas} mudar={set("despesas")} />
          <Texto nome="Pró-labore (R$)" valor={v.proLabore} mudar={set("proLabore")} />
          <Texto nome="Custos do CNPJ (R$)" valor={v.custosCNPJ} mudar={set("custosCNPJ")} />
          <Texto nome="Alíquota no CPF, hipótese (%)" valor={v.aliquotaCPF} mudar={set("aliquotaCPF")} />
        </div>
      </div>
      <div className="card bloco table-wrap">
        <h3>Cenários lado a lado</h3>
        <table className="t">
          <thead><tr><th>Item</th>{cenarios.map((c) => <th key={c.nome} className="num">{c.nome}</th>)}</tr></thead>
          <tbody>{linhas.map(([nome, f]) => <tr key={nome}><td>{nome}</td>{cenarios.map((c) => <td key={c.nome} className="num">{f(c.s)}</td>)}</tr>)}</tbody>
        </table>
        <p className="nota-rodape">Tabelas dos Anexos III e V da LC 123/2006, usando 12 vezes a receita do mês. Fator R é o pró-labore e a folha sobre a receita: 28% ou mais leva ao Anexo III. Não calcula o IR do pró-labore nem a mudança do IBS e da CBS a partir de 2027. A tributação sobre lucro distribuído precisa ser conferida com o contador. A <Link href="/operacoes/impostos/">aba Impostos</Link> continua com a conta rápida do mês.</p>
      </div>
    </>
  );
}

export function Obrigacoes({ d }: Aba) {
  return (
    <>
      <div className="card bloco">
        <h3>Obrigações, autonomia e fontes</h3>
        <ul className="itens">
          {obrigacoes.map((o) => (
            <li key={o.chave}>
              <details>
                <summary className="item-linha">
                  <strong>{o.nome}</strong>
                  <span>{o.periodicidade}{o.quemDeve === "pf" ? ", pessoa física" : ""}</span>
                  <span>Aplica: {aplica(o, d.perfil)}</span>
                  <span>Sozinho: {o.sozinho}</span>
                </summary>
                <dl className="respostas item-corpo">
                  {([
                    ["Para que serve", o.finalidade], ["Depende de", o.depende.join(", ")], ["Vencimento", o.vencimento], ["Órgão", o.orgao], ["Como fazer", `${o.passos.join(". ")}.`], ["Custo", o.custo], ["Se não cumprir", o.atraso],
                    ["Precisa de contador", o.contador], ["Automação", `${o.automacao}. API oficial: ${o.api}`], ["Certificado", o.certificado], ["Gov.br", o.govbr], ["Procuração", o.procuracao], ["Serviço pago", o.externo],
                    ["Base legal", o.base], ["Vigência", o.vigencia], ["Verificado em", o.verificado ? dataBR(o.verificado) : "A confirmar no texto oficial"], ["Validar com contador", o.validar || "Não"],
                  ] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                  <div><dt>Fontes</dt><dd><a href={o.fonte.url} target="_blank" rel="noopener noreferrer">{o.fonte.titulo}</a> · <a href={o.portal.url} target="_blank" rel="noopener noreferrer">{o.portal.titulo}</a></dd></div>
                </dl>
              </details>
            </li>
          ))}
        </ul>
      </div>
      <div className="card bloco">
        <h3>O que muda de 2026 em diante</h3>
        <dl className="respostas">
          {mudancas.map((m) => (
            <div key={m.titulo}>
              <dt>{m.quando}: {m.titulo}</dt>
              <dd>{m.detalhe} <a href={m.fonte.url} target="_blank" rel="noopener noreferrer">{m.fonte.titulo}</a>. {m.verificado ? `Conferido em ${dataBR(m.verificado)}.` : "A confirmar no texto oficial."}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="card bloco">
        <h3>Emissão automática de NFS-e</h3>
        <dl className="respostas">
          <div><dt>Já existe no painel</dt><dd>Emissor nacional escrito, fila de confirmação, trava contra nota duplicada, cancelamento, XML e consulta do cliente. Fica em <Link href="/operacoes/notas/">Notas fiscais</Link> e não emite sem certificado e município.</dd></div>
          <div><dt>Recorrentes e avulsos</dt><dd>Entram pela busca de pagamentos dos sistemas a cada meia hora. Gateway novo precisa aparecer na rota do sistema que cobra.</dd></div>
          <div><dt>Pix manual</dt><dd>O lançado no sistema já entra na fila. O lançado aqui em Receitas ainda não emite nota.</dd></div>
          <div><dt>Estornos</dt><dd>Estorno depois da nota pede cancelamento manual, dentro do prazo do município.</dd></div>
          <div><dt>Falta</dt><dd>Certificado A1, código do município e do serviço, percentual do Simples e um teste no ambiente de homologação. Envio por e-mail ao cliente fica com cada sistema.</dd></div>
          <div><dt>Custo</dt><dd>API do governo sem taxa. Certificado cerca de R$ 90 a R$ 275 por ano. Intermediários cobram por nota e não são necessários.</dd></div>
        </dl>
      </div>
    </>
  );
}

const prioridades: Record<number, string> = { 1: "Alta", 2: "Média", 3: "Baixa" };

export function Contador({ d, salvar }: Aba) {
  const nova = useRascunho({ texto: "", prioridade: "2" });
  return (
    <div className="card bloco">
      <h3>Perguntas para o contador</h3>
      <ul className="itens">
        {[...d.perguntas].sort((a, b) => a.prioridade - b.prioridade).map((p) => (
          <li key={p.chave}>
            <details>
              <summary className="item-linha">
                <strong>{p.texto}</strong>
                <span>Prioridade {prioridades[p.prioridade]?.toLowerCase()}</span>
                <span className={`selo selo-${p.validadoEm ? "cumprida" : p.resposta ? "aguardando" : "desconhecida"}`}>{p.validadoEm ? `Validada em ${dataBR(p.validadoEm)}` : p.resposta ? "Respondida, sem data de validação" : "Sem resposta"}</span>
              </summary>
              <Resposta p={p} d={d} salvar={salvar} />
            </details>
          </li>
        ))}
      </ul>
      <form className="item-corpo" onSubmit={enviar(async () => (await salvar("pergunta", nova.v)) && nova.trocar({ texto: "", prioridade: "2" }))}>
        <div className="campos">
          <Texto nome="Nova pergunta" valor={nova.v.texto} mudar={nova.set("texto")} />
          <Escolha nome="Prioridade" valor={nova.v.prioridade} opcoes={{ "1": "Alta", "2": "Média", "3": "Baixa" }} mudar={nova.set("prioridade")} />
        </div>
        <div className="acoes"><button className="btn" type="submit">Adicionar</button></div>
      </form>
    </div>
  );
}

function Resposta({ p, d, salvar }: Aba & { p: Pergunta }) {
  const { v, set } = useRascunho({ resposta: p.resposta, decisao: p.decisao, respondidoPor: p.respondidoPor, validadoEm: p.validadoEm });
  return (
    <form className="item-corpo" onSubmit={enviar(() => salvar("pergunta", { ...v, chave: p.chave, texto: p.texto, prioridade: p.prioridade }))}>
      <Campo nome="Resposta ou orientação"><textarea className="input" rows={4} value={v.resposta} onChange={(e) => set("resposta")(e.target.value)} /></Campo>
      <Texto nome="Decisão tomada" valor={v.decisao} mudar={set("decisao")} />
      <div className="campos">
        <Texto nome="Quem respondeu" valor={v.respondidoPor} mudar={set("respondidoPor")} />
        <Texto nome="Validado em" tipo="date" valor={v.validadoEm} mudar={set("validadoEm")} />
      </div>
      <Comprovantes alvo={`pergunta:${p.chave}`} anexos={d.anexos} salvar={salvar} />
      <div className="acoes"><button className="btn btn-primary" type="submit">Salvar resposta</button></div>
    </form>
  );
}

export function Riscos({ d }: Aba) {
  const lista = riscos({ perfil: d.perfil, registros: d.registros, entradas: entradas(d.pagamentos, d.lancamentos, d.regras, d.ajustes), hoje: d.hoje });
  return (
    <>
      {(["confirmado", "potencial"] as const).map((nivel) => (
        <div key={nivel} className="card bloco">
          <h3>{nivel === "confirmado" ? "Confirmados" : "Potenciais"}</h3>
          <dl className="respostas">
            {lista.filter((r) => r.nivel === nivel).map((r) => <div key={r.titulo}><dt>{r.titulo}</dt><dd>{r.detalhe} <b>O que fazer:</b> {r.fazer}</dd></div>)}
          </dl>
          {!lista.some((r) => r.nivel === nivel) && <p className="nota-rodape">{nivel === "confirmado" ? "Nenhum. Só entra aqui o que você marcar como pendente, vencido e com base em fato." : "Nenhum."}</p>}
        </div>
      ))}
    </>
  );
}

// aspas em tudo e sem fórmula escondida ao abrir na planilha
const celula = (v: unknown) => `"${String(v ?? "").replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
const dinheiro = (c: number) => (c / 100).toFixed(2).replace(".", ",");

function baixar(nome: string, linhas: unknown[][]) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + linhas.map((l) => l.map(celula).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nome });
  a.click();
  URL.revokeObjectURL(url);
}

export function Relatorio({ d }: Aba) {
  const [ano, setAno] = useState(d.hoje.slice(0, 4));
  const lista = entradas(d.pagamentos, d.lancamentos, d.regras, d.ajustes);
  const doAno = lista.filter((e) => mesLocal(e.data).startsWith(ano));
  const meses = competencias(d.perfil, d.hoje).filter((m) => m.startsWith(ano));
  const retro = retroativo(lista, meses.filter((m) => noSimples(d.perfil, m)), d.hoje);
  const anos = [...new Set([d.hoje.slice(0, 4), ...lista.map((e) => mesLocal(e.data).slice(0, 4))])].sort().reverse();
  const registros = d.registros.filter((r) => r.competencia.startsWith(ano));
  const porMes = meses.map((m) => ({ m, t: totais(doAno.filter((e) => mesLocal(e.data) === m)) }));
  const vista = (m: string) => !noSimples(d.perfil, m) ? "Fora do Simples" : situacoesVistas[situacaoVista(d.registros.find((r) => r.obrigacao === "pgdas" && r.competencia === m), vencimento("pgdas", m), d.hoje)];

  return (
    <>
      <div className="card bloco sem-impressao">
        <h3>Relatório para o contador</h3>
        <Escolha nome="Ano" valor={ano} opcoes={Object.fromEntries(anos.map((a) => [a, a]))} mudar={setAno} />
        <div className="acoes">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>Imprimir ou salvar em PDF</button>
          <button type="button" className="btn" onClick={() => baixar(`receitas-${ano}.csv`, [["Data", "Produto", "Forma", "Cliente", "Documento", "Bruto", "Estornos", "Taxa", "Quem recebeu", "Classificação", "Validado por", "Nota", "Código"], ...doAno.map((e) => [dataBR(e.data), produto(e.sistema), e.metodo, e.cliente, e.documento, dinheiro(e.valor), dinheiro(e.estornado), dinheiro(e.taxa ?? 0), titulares[e.titular], classes[e.classe], e.validadoPor, e.nota, e.id])])}>Receitas em CSV</button>
          <button type="button" className="btn" onClick={() => baixar(`obrigacoes-${ano}.csv`, [["Obrigação", "Competência", "Situação", "Base", "Estimado", "Efetivo", "Validado por", "Validado em", "Observação"], ...registros.map((r) => [obrigacaoDe(r.obrigacao)?.nome, mesBR(r.competencia), situacoesVistas[situacaoVista(r, vencimento(r.obrigacao, r.competencia), d.hoje)], r.base, r.valorEstimado === null ? "" : dinheiro(r.valorEstimado), r.valorEfetivo === null ? "" : dinheiro(r.valorEfetivo), r.validadoPor, r.validadoEm, r.observacao])])}>Obrigações em CSV</button>
          <button type="button" className="btn" onClick={() => baixar("perguntas.csv", [["Prioridade", "Pergunta", "Resposta", "Decisão", "Quem", "Validado em"], ...d.perguntas.map((p) => [prioridades[p.prioridade], p.texto, p.resposta, p.decisao, p.respondidoPor, p.validadoEm])])}>Perguntas em CSV</button>
        </div>
      </div>

      <div className="card bloco table-wrap">
        <h3>Resumo de {ano}, gerado em {dataBR(d.hoje)}</h3>
        <p className="nota-rodape">Cadastro: abertura {dataBR(d.perfil.abertura) || "não informada"}, CNPJ {d.perfil.cnpj || "não informado"}, tipo {d.perfil.natureza || "não informado"}, Simples {d.perfil.simples}, município {d.perfil.municipio || "não informado"}. Receitas são fato dos sistemas. Classificações são decisão registrada. Multas e impostos são estimativa.</p>
        <table className="t">
          <thead><tr><th>Mês</th><th className="num">Receita bruta</th><th className="num">Pessoa física</th><th className="num">CNPJ</th><th className="num">Sem classificação</th><th>PGDAS-D</th><th className="num">Multa A</th><th className="num">Total B</th></tr></thead>
          <tbody>
            {porMes.map(({ m, t }) => {
              const r = retro.find((x) => x.mes === m);
              return (
                <tr key={m}>
                  <td>{mesBR(m)}</td>
                  {[t.receita, t.pf, t.pj, t.semClasse].map((v, i) => <td key={i} className="num">{reais(v)}</td>)}
                  <td>{vista(m)}</td>
                  <td className="num">{reais(r?.atrasado ? r.a.total : 0)}</td>
                  <td className="num">{reais(r?.b.total ?? 0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <h4>Perguntas em aberto</h4>
        <ol>{d.perguntas.filter((p) => !p.validadoEm).sort((a, b) => a.prioridade - b.prioridade).map((p) => <li key={p.chave}>{p.texto}</li>)}</ol>
      </div>

      <details className="card bloco sem-impressao">
        <summary>Histórico de mudanças ({d.historico.length} mais recentes)</summary>
        <ul className="itens">{d.historico.map((h, i) => <li key={i} className="regra"><span>{new Date(h.quando).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {h.acao} · {h.alvo}</span></li>)}</ul>
      </details>
    </>
  );
}
