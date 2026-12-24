"use client";

// Transição do CPF para o CNPJ: quem recebeu e como cada entrada deve ser tratada.
import { useState } from "react";
import { gateways, metodos, reais } from "@/lib/format";
import { sistemas } from "@/lib/empresa";
import { classes, entradas, mesLocal, titulares, totais, type Entrada } from "@/lib/fiscal";
import { Escolha, Texto, dataBR, enviar, mesBR, paraCentavos, produto, useRascunho, type Aba } from "./comum";

const nomesMetodo: Record<string, string> = { ...metodos, transferencia: "Transferência" };
const agrupar = (lista: Entrada[], chave: (e: Entrada) => string) => {
  const grupos = new Map<string, Entrada[]>();
  for (const e of lista) grupos.set(chave(e), [...(grupos.get(chave(e)) ?? []), e]);
  return [...grupos].sort((a, b) => b[0].localeCompare(a[0]));
};

export default function Receitas({ d, salvar }: Aba) {
  const [por, setPor] = useState("mes");
  const [ano, setAno] = useState("");
  const [sistema, setSistema] = useState("");
  const [soPendentes, setSoPendentes] = useState("");
  const [mostrar, setMostrar] = useState(25);
  const [aberto, setAberto] = useState("");

  const todas = entradas(d.pagamentos, d.lancamentos, d.regras, d.ajustes);
  const lista = todas.filter((e) => (!ano || mesLocal(e.data).startsWith(ano)) && (!sistema || e.sistema === sistema));
  const chaves: Record<string, (e: Entrada) => string> = {
    mes: (e) => mesLocal(e.data),
    sistema: (e) => produto(e.sistema),
    metodo: (e) => nomesMetodo[e.metodo] ?? e.metodo,
    gateway: (e) => gateways[e.gateway ?? ""] ?? e.gateway!,
    titular: (e) => titulares[e.titular],
  };
  const produtos = { "": "Todos", ...Object.fromEntries(sistemas.map((s) => [s.slug, s.nome])) };
  const detalhe = lista.filter((e) => !soPendentes || !e.classe);

  return (
    <>
      <div className="card bloco table-wrap">
        <h3>Receitas consolidadas</h3>
        <div className="campos">
          <Escolha nome="Agrupar por" valor={por} opcoes={{ mes: "Mês", sistema: "Produto", metodo: "Forma de pagamento", gateway: "Gateway", titular: "Quem recebeu" }} mudar={setPor} />
          <Escolha nome="Ano" valor={ano} opcoes={{ "": "Todos", ...Object.fromEntries([...new Set(todas.map((e) => mesLocal(e.data).slice(0, 4)))].sort().map((a) => [a, a])) }} mudar={setAno} />
          <Escolha nome="Produto" valor={sistema} opcoes={produtos} mudar={setSistema} />
        </div>
        <table className="t">
          <thead><tr><th>Grupo</th><th className="num">Cobrado</th><th className="num">Estornos</th><th className="num">Receita bruta</th><th className="num">Taxas</th><th className="num">Após taxas</th><th className="num">Pessoa física</th><th className="num">CNPJ</th><th className="num">Sem classificação</th></tr></thead>
          <tbody>
            {[...agrupar(lista, chaves[por]!), ["Total", lista] as [string, Entrada[]]].map(([g, itens]) => {
              const t = totais(itens);
              return (
                <tr key={g}>
                  <td>{por === "mes" ? mesBR(g) : g}</td>
                  {[t.bruto, t.estornos, t.receita, t.taxas, t.receita - t.taxas, t.pf, t.pj, t.semClasse].map((v, i) => <td key={i} className="num">{reais(v)}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="nota-rodape">Cobrado, estornos e forma vêm dos sistemas. O imposto incide sobre a receita bruta: a taxa do gateway não sai da conta. O mês é o do pagamento, que no regime de competência pode não ser o da venda. Transferência entre contas suas não conta.</p>
      </div>

      <Regras d={d} salvar={salvar} produtos={produtos} />
      <Lancar d={d} salvar={salvar} produtos={produtos} />

      <div className="card bloco">
        <h3>Entrada por entrada</h3>
        <Escolha nome="Mostrar" valor={soPendentes} opcoes={{ "": "Todas", sim: "Só sem classificação" }} mudar={setSoPendentes} />
        <ul className="itens">
          {detalhe.slice(0, mostrar).map((e) => (
            <li key={e.id}>
              <button type="button" className="item-linha" aria-expanded={aberto === e.id} onClick={() => setAberto(aberto === e.id ? "" : e.id)}>
                <strong>{reais(e.receita)}</strong>
                <span>{dataBR(e.data)} · {produto(e.sistema)} · {nomesMetodo[e.metodo] ?? e.metodo}</span>
                <span>{e.cliente}</span>
                <span className={`selo selo-${e.classe || "desconhecida"}`}>{classes[e.classe]} · {titulares[e.titular]}</span>
              </button>
              {aberto === e.id && <Ajustar d={d} salvar={salvar} e={e} />}
            </li>
          ))}
        </ul>
        {detalhe.length > mostrar && <button type="button" className="btn" onClick={() => setMostrar(mostrar + 50)}>Mostrar mais ({detalhe.length - mostrar})</button>}
      </div>
    </>
  );
}

function Ajustar({ d, salvar, e }: Aba & { e: Entrada }) {
  const a = d.ajustes.find((x) => x.pagamentoId === e.id);
  const { v, set } = useRascunho({ titular: a?.titular ?? "", classe: a?.classe ?? "", validadoPor: a?.validadoPor ?? "", observacao: a?.observacao ?? "" });
  return (
    <form className="item-corpo" onSubmit={enviar(() => salvar("ajuste", { ...v, pagamentoId: e.id }))}>
      <div className="campos">
        <Escolha nome="Quem recebeu" valor={v.titular} opcoes={{ ...titulares, "": "Seguir a regra" }} mudar={set("titular")} />
        <Escolha nome="Classificação" valor={v.classe} opcoes={{ ...classes, "": "Seguir a regra" }} mudar={set("classe")} />
        <Texto nome="Validado por" valor={v.validadoPor} mudar={set("validadoPor")} />
        <Texto nome="Observação" valor={v.observacao} mudar={set("observacao")} />
      </div>
      <div className="acoes">
        <button className="btn btn-primary" type="submit">Salvar esta entrada</button>
        {e.origem === "lancamento" && <button type="button" className="btn" onClick={() => void salvar("anular-lancamento", { id: Number(e.id.split(":")[1]) })}>Anular lançamento</button>}
      </div>
    </form>
  );
}

type ComProdutos = Aba & { produtos: Record<string, string> };

function Regras({ d, salvar, produtos }: ComProdutos) {
  const vazio = { sistema: "", metodo: "", gateway: "", de: "", ate: "", titular: "", classe: "", validadoPor: "", observacao: "" };
  const { v, set, trocar } = useRascunho(vazio);
  const porGateway = { "": "Todos", stripe: "Stripe", abacatepay: "AbacatePay", manual: "Manual" };
  const formas = { "": "Todas", cartao: "Cartão", pix: "Pix", manual: "Lançamento manual", transferencia: "Transferência" };
  return (
    <div className="card bloco">
      <h3>Regras por período, gateway e forma de pagamento</h3>
      <ul className="itens">
        {d.regras.filter((r) => r.ativa).map((r) => (
          <li key={r.id} className="regra">
            <span>
              {produtos[r.sistema] ?? r.sistema}, {r.gateway ? `${gateways[r.gateway] ?? r.gateway}, ` : ""}{formas[r.metodo as keyof typeof formas] ?? r.metodo}, {r.de ? `de ${dataBR(r.de)}` : "desde sempre"} {r.ate ? `até ${dataBR(r.ate)}` : "em diante"}:{" "}
              {r.titular && `recebido no ${titulares[r.titular]}`} {r.classe && `· ${classes[r.classe]} (validado por ${r.validadoPor})`}
            </span>
            <button type="button" className="btn btn-pequeno" onClick={() => void salvar("desativar-regra", { id: r.id })}>Desativar</button>
          </li>
        ))}
      </ul>
      <form onSubmit={enviar(async () => (await salvar("regra", v)) && trocar(vazio))}>
        <div className="campos">
          <Escolha nome="Produto" valor={v.sistema} opcoes={produtos} mudar={set("sistema")} />
          <Escolha nome="Gateway" valor={v.gateway} opcoes={porGateway} mudar={set("gateway")} />
          <Escolha nome="Forma" valor={v.metodo} opcoes={formas} mudar={set("metodo")} />
          <Texto nome="De" tipo="date" valor={v.de} mudar={set("de")} />
          <Texto nome="Até" tipo="date" valor={v.ate} mudar={set("ate")} />
          <Escolha nome="Quem recebeu" valor={v.titular} opcoes={titulares} mudar={set("titular")} />
          <Escolha nome="Classificação" valor={v.classe} opcoes={classes} mudar={set("classe")} />
          <Texto nome="Validado por" valor={v.validadoPor} mudar={set("validadoPor")} dica="obrigatório para classificar" />
          <Texto nome="Observação" valor={v.observacao} mudar={set("observacao")} />
        </div>
        <div className="acoes"><button className="btn btn-primary" type="submit">Criar regra</button></div>
      </form>
      <p className="nota-rodape">A regra mais nova vale sobre a mais antiga, e o ajuste de uma entrada vale sobre as regras. Nenhum pagamento é alterado.</p>
    </div>
  );
}

function Lancar({ salvar, produtos }: ComProdutos) {
  const vazio = { data: "", valor: "", descricao: "", meio: "pix", sistema: "", titular: "", tipo: "venda", pagamentoId: "" };
  const { v, set, trocar } = useRascunho(vazio);
  return (
    <details className="card bloco">
      <summary>Lançar Pix ou transferência que não está nos sistemas</summary>
      <form onSubmit={enviar(async () => (await salvar("lancamento", { ...v, valor: paraCentavos(v.valor) })) && trocar(vazio))}>
        <div className="campos">
          <Texto nome="Data" tipo="date" valor={v.data} mudar={set("data")} />
          <Texto nome="Valor (R$)" valor={v.valor} mudar={set("valor")} />
          <Texto nome="Descrição" valor={v.descricao} mudar={set("descricao")} />
          <Escolha nome="Meio" valor={v.meio} opcoes={{ pix: "Pix", transferencia: "Transferência", outro: "Outro" }} mudar={set("meio")} />
          <Escolha nome="Produto" valor={v.sistema} opcoes={{ ...produtos, "": "Nenhum" }} mudar={set("sistema")} />
          <Escolha nome="Quem recebeu" valor={v.titular} opcoes={titulares} mudar={set("titular")} />
          <Escolha nome="O que é" valor={v.tipo} opcoes={{ venda: "Venda ou serviço", transferencia_propria: "Transferência entre contas minhas", outro: "Outro" }} mudar={set("tipo")} />
          <Texto nome="Já está no sistema com o código" valor={v.pagamentoId} mudar={set("pagamentoId")} dica="opcional, evita contar duas vezes" />
        </div>
        <div className="acoes"><button className="btn btn-primary" type="submit">Lançar</button></div>
      </form>
    </details>
  );
}
