"use client";

// Calendário (uma obrigação por linha) e Retroativo (uma competência por linha).
import { useState } from "react";
import { reais } from "@/lib/format";
import {
  aplica, bases, competencias, entradas, mesesDoSimples, noSimples, obrigacoes, obrigacaoDe, retroativo, situacaoVista, situacoes, situacoesVistas, vencimento,
  type Registro,
} from "@/lib/fiscal";
import { Comprovantes, Escolha, SeloBase, SeloSituacao, Texto, dataBR, emReais, enviar, mesBR, paraCentavos, useRascunho, type Aba } from "./comum";

export function Calendario({ d, salvar }: Aba) {
  const anos = [...new Set(competencias(d.perfil, d.hoje).map((m) => m.slice(0, 4)))].reverse();
  const [ano, setAno] = useState(d.hoje.slice(0, 4));
  const [filtro, setFiltro] = useState("");
  const [aberto, setAberto] = useState("");

  const meses = competencias(d.perfil, d.hoje).filter((m) => m.startsWith(ano));
  const aplicaveis = obrigacoes.filter((o) => aplica(o, d.perfil) !== "não");
  const linhas = aplicaveis
    .flatMap((o) => (o.periodicidade === "mensal" ? meses : o.periodicidade === "anual" && !(o.chave === "defis" && Number(ano) >= 2027) ? [ano] : []).map((competencia) => {
      const registro = d.registros.find((r) => r.obrigacao === o.chave && r.competencia === competencia);
      const vence = vencimento(o.chave, competencia);
      return { o, competencia, registro, vence, vista: situacaoVista(registro, vence, d.hoje) };
    }))
    .filter((l) => !["pgdas", "das", "defis"].includes(l.o.chave) || noSimples(d.perfil, l.competencia))
    .filter((l) => !filtro || l.o.chave === filtro)
    .sort((a, b) => (b.vence ?? "").localeCompare(a.vence ?? ""));

  return (
    <div className="card bloco">
      <h3>Calendário fiscal</h3>
      <div className="campos">
        <Escolha nome="Ano da competência" valor={ano} opcoes={Object.fromEntries(anos.map((a) => [a, a]))} mudar={setAno} />
        <Escolha nome="Obrigação" valor={filtro} opcoes={{ "": "Todas", ...Object.fromEntries(aplicaveis.map((o) => [o.chave, o.nome])) }} mudar={setFiltro} />
      </div>
      <ul className="itens">
        {linhas.map((l) => {
          const id = `${l.o.chave}:${l.competencia}`;
          return (
            <li key={id}>
              <button type="button" className="item-linha" aria-expanded={aberto === id} onClick={() => setAberto(aberto === id ? "" : id)}>
                <strong>{l.o.nome}</strong>
                <span>{mesBR(l.competencia)}</span>
                <span>{l.vence ? `Vence ${dataBR(l.vence)}` : "Sem data fixa"}</span>
                <SeloSituacao s={l.vista} nome={situacoesVistas[l.vista]} />
                {l.vista === "desconhecida" && l.vence && l.vence < d.hoje && <span className="nota-rodape">prazo passou, conferir</span>}
              </button>
              {aberto === id && (
                <div className="item-corpo">
                  <p><b>Órgão:</b> {l.o.orgao}. <b>Portal:</b> <a href={l.o.portal.url} target="_blank" rel="noopener noreferrer">{l.o.portal.titulo}</a></p>
                  <p><b>Como cumprir:</b> {l.o.passos.join(". ")}.</p>
                  <p><b>Se atrasar:</b> {l.o.atraso}</p>
                  <Ficha d={d} salvar={salvar} obrigacao={l.o.chave} competencia={l.competencia} registro={l.registro} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!linhas.length && <p className="nota-rodape">Nada para este filtro.</p>}
    </div>
  );
}

function Ficha({ d, salvar, obrigacao, competencia, registro }: Aba & { obrigacao: string; competencia: string; registro?: Registro }) {
  const { v, set } = useRascunho({
    situacao: registro?.situacao ?? "desconhecida",
    base: registro?.base ?? "inferencia",
    valorEstimado: emReais(registro?.valorEstimado ?? null),
    valorEfetivo: emReais(registro?.valorEfetivo ?? null),
    observacao: registro?.observacao ?? "",
    validadoPor: registro?.validadoPor ?? "",
    validadoEm: registro?.validadoEm ?? "",
  });
  const alvo = `${obrigacao}:${competencia}`;
  return (
    <form onSubmit={enviar(() => salvar("registro", { ...v, obrigacao, competencia, valorEstimado: paraCentavos(v.valorEstimado), valorEfetivo: paraCentavos(v.valorEfetivo) }))}>
      <div className="campos">
        <Escolha nome="Situação" valor={v.situacao} opcoes={situacoes} mudar={set("situacao")} />
        <Escolha nome="Essa informação é" valor={v.base} opcoes={bases} mudar={set("base")} />
        <Texto nome="Valor estimado (R$)" valor={v.valorEstimado} mudar={set("valorEstimado")} />
        <Texto nome="Valor efetivo (R$)" valor={v.valorEfetivo} mudar={set("valorEfetivo")} />
        <Texto nome="Validado por" valor={v.validadoPor} mudar={set("validadoPor")} />
        <Texto nome="Validado em" tipo="date" valor={v.validadoEm} mudar={set("validadoEm")} />
      </div>
      <Texto nome="Observações" valor={v.observacao} mudar={set("observacao")} />
      <Comprovantes alvo={alvo} anexos={d.anexos} salvar={salvar} />
      <div className="acoes"><button className="btn btn-primary" type="submit">Salvar situação</button></div>
    </form>
  );
}

export function Retroativo({ d, salvar }: Aba) {
  const [aliquota, setAliquota] = useState("6");
  const [selic, setSelic] = useState("1");
  const [aberto, setAberto] = useState("");
  const lista = entradas(d.pagamentos, d.lancamentos, d.regras, d.ajustes);
  const linhas = retroativo(lista, mesesDoSimples(d.perfil, d.hoje), d.hoje, Number(aliquota.replace(",", ".")) || 0, Number(selic.replace(",", ".")) || 0).reverse();
  const atrasadas = linhas.filter((l) => l.atrasado);
  const total = (f: (l: (typeof linhas)[number]) => number) => atrasadas.reduce((a, l) => a + f(l), 0);

  return (
    <>
      <div className="notice">
        Nenhum cenário é o certo por padrão. A: o CNPJ não faturou. B: o que entrou é da empresa. Só valem para optante do Simples. Os prazos contam feriados nacionais, não os do município.
      </div>
      {d.perfil.simplesDesde && <div className="notice">Só entram competências a partir de {dataBR(d.perfil.simplesDesde)}, quando vale a opção pelo Simples. O que veio antes é de outro regime.</div>}
      {!d.perfil.abertura && <div className="notice">Sem a data de abertura, a lista começa em janeiro deste ano. Informe em Situação.</div>}
      <div className="kpis">
        <div className="card kpi"><div className="label">Cenário A, se nada foi entregue</div><div className="value">{reais(total((l) => l.a.total))}</div><div className="delta">Só multa mínima do PGDAS-D</div></div>
        <div className="card kpi"><div className="label">Cenário B, se nada foi entregue</div><div className="value">{reais(total((l) => l.b.total))}</div><div className="delta">Imposto {reais(total((l) => l.b.imposto))}, o resto é multa e juros</div></div>
      </div>
      <div className="card bloco">
        <h3>Competência a competência</h3>
        <div className="campos">
          <Texto nome="Alíquota do cenário B (%)" valor={aliquota} mudar={setAliquota} />
          <Texto nome="Juros por mês, hipótese (%)" valor={selic} mudar={setSelic} />
        </div>
        <ul className="itens">
          {linhas.map((l) => {
            const m = d.meses.find((x) => x.mes === l.mes);
            const reg = d.registros.find((r) => r.obrigacao === "pgdas" && r.competencia === l.mes);
            const vista = situacaoVista(reg, l.vence, d.hoje);
            return (
              <li key={l.mes}>
                <button type="button" className="item-linha" aria-expanded={aberto === l.mes} onClick={() => setAberto(aberto === l.mes ? "" : l.mes)}>
                  <strong>{mesBR(l.mes)}</strong>
                  <span>Entrou {reais(l.receita)}</span>
                  <span>A: {reais(l.atrasado ? l.a.total : 0)} · B: {reais(l.b.total)}</span>
                  <SeloSituacao s={vista} nome={`PGDAS-D: ${situacoesVistas[vista]}`} />
                </button>
                {aberto === l.mes && (
                  <div className="item-corpo">
                    <p>Vencimento {dataBR(l.vence)}. Cenário B: imposto {reais(l.b.imposto)}, multa da declaração {reais(l.b.multaDeclaracao)}, multa da guia {reais(l.b.multaGuia)}, juros {reais(l.b.juros)}. <SeloBase base="inferencia" /></p>
                    <p><b>Para regularizar:</b> consultar o período no {" "}<a href={obrigacaoDe("pgdas")!.portal.url} target="_blank" rel="noopener noreferrer">Portal do Simples</a>, transmitir ou retificar o PGDAS-D, gerar o DAS atualizado e guardar o recibo. Documentos: extratos, lista de vendas e Cartão CNPJ. O direito de cobrar costuma prescrever em cinco anos.</p>
                    <Mes mes={l.mes} d={d} salvar={salvar} key={JSON.stringify(m)} />
                    <h4>Situação do PGDAS-D</h4>
                    <Ficha d={d} salvar={salvar} obrigacao="pgdas" competencia={l.mes} registro={reg} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

const temOuNao = { desconhecido: "Não sei", com: "Houve", sem: "Não houve" };

function Mes({ mes, d, salvar }: Aba & { mes: string }) {
  const m = d.meses.find((x) => x.mes === mes);
  const { v, set } = useRascunho({
    faturamento: m?.faturamento ?? "desconhecido",
    movimentacao: m?.movimentacao ?? "desconhecido",
    atividade: m?.atividade ?? "desconhecido",
    observacao: m?.observacao ?? "",
    validadoPor: m?.validadoPor ?? "",
  });
  return (
    <form onSubmit={enviar(() => salvar("mes", { ...v, mes }))}>
      <h4>O que houve no CNPJ neste mês</h4>
      <div className="campos">
        <Escolha nome="Faturamento" valor={v.faturamento} opcoes={temOuNao} mudar={set("faturamento")} />
        <Escolha nome="Movimentação financeira" valor={v.movimentacao} opcoes={temOuNao} mudar={set("movimentacao")} />
        <Escolha nome="Atividade da empresa" valor={v.atividade} opcoes={{ desconhecido: "Não sei", ativa: "Ativa", inativa: "Inativa" }} mudar={set("atividade")} />
        <Texto nome="Validado por" valor={v.validadoPor} mudar={set("validadoPor")} />
      </div>
      <Texto nome="Observação" valor={v.observacao} mudar={set("observacao")} />
      <div className="acoes"><button className="btn" type="submit">Salvar o mês</button></div>
    </form>
  );
}
