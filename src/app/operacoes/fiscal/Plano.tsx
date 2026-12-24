"use client";

// Passo a passo de quem fatura com software pelo Simples: quanto pagar, quando, onde e com que lei.
import { useState } from "react";
import Link from "next/link";
import { reais } from "@/lib/format";
import { entradas, mesLocal, mesSeguinte, noSimples, parametros, planoProLabore, totais, vencimento, type Ano, type Caminho, type Fonte } from "@/lib/fiscal";
import { Escolha, Texto, dataBR, mesBR, paraCentavos, type Aba } from "./comum";

const planalto = "https://www.planalto.gov.br/ccivil_03/";
const leis = {
  anexos: { titulo: "LC 123, art. 18, §§ 5º-D, 5º-J, 5º-K, 5º-M e 24", url: `${planalto}leis/lcp/lcp123.htm` },
  lucro: { titulo: "LC 123, art. 14", url: `${planalto}leis/lcp/lcp123.htm` },
  fatorR: { titulo: "Resolução CGSN 140, arts. 26, 40 e 72", url: "https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=92278" },
  darf: { titulo: "Lei 10.666/2003, art. 4º", url: `${planalto}leis/2003/l10.666.htm` },
  inss: { titulo: "Lei 8.212/1991, arts. 21 e 30", url: `${planalto}leis/l8212cons.htm` },
  irrf: { titulo: "Receita Federal: tabela de 2026", url: "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026" },
  lei15270: { titulo: "Lei 15.270/2025", url: `${planalto}_ato2023-2026/2025/lei/l15270.htm` },
  minimo: { titulo: "Decreto 13.219/2026", url: `${planalto}_ato2023-2026/2026/decreto/d13219.htm` },
  dctfweb: { titulo: "IN RFB 2.237, art. 6º", url: "https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=141910" },
  api: { titulo: "Receita Federal: nova API do PGDAS-D", url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/receita-federal-divulga-documentacao-da-nova-api-do-pgdas-d" },
} satisfies Record<string, Fonte>;

const portal = {
  simples: "https://www8.receita.fazenda.gov.br/SimplesNacional/",
  esocial: "https://www.gov.br/esocial/pt-br",
  ecac: "https://cav.receita.fazenda.gov.br/",
};

const Lei = ({ de }: { de: keyof typeof leis }) => <a href={leis[de].url} target="_blank" rel="noopener noreferrer">{leis[de].titulo}</a>;
const Site = ({ url, children }: { url: string; children: string }) => <a href={url} target="_blank" rel="noopener noreferrer">{children}</a>;

export default function Plano({ d }: Aba) {
  const lista = entradas(d.pagamentos, d.lancamentos, d.regras, d.ajustes);
  const mes = d.hoje.slice(0, 7);
  const ultimos = [mesSeguinte(mes, -3), mesSeguinte(mes, -2), mesSeguinte(mes, -1)];
  const media = Math.round(totais(lista.filter((e) => ultimos.includes(mesLocal(e.data)))).receita / 3);

  const [receita, setReceita] = useState((media / 100).toFixed(2).replace(".", ","));
  const [ano, setAno] = useState<Ano>(2027);
  const [competencia, setCompetencia] = useState(mes < "2027-01" ? "2027-01" : mes);
  const r = paraCentavos(receita) || 0;
  const p = planoProLabore(r, ano);
  const usaProLabore = r > 0 && p.melhor.anexo === "III";
  const diferenca = Math.abs(p.sem.total - p.com.total);
  const vence = (chave: string) => dataBR(vencimento(chave, competencia) ?? "");

  const linhas: [string, (c: Caminho) => string][] = [
    ["Anexo do Simples", (c) => c.anexo],
    ["Pró-labore", (c) => reais(c.proLabore)],
    ["DAS", (c) => reais(c.das)],
    ["INSS descontado (11%)", (c) => reais(c.inss)],
    ["Imposto de renda na fonte", (c) => reais(c.irrf)],
    ["Total de impostos no mês", (c) => reais(c.total)],
    ["Fica para você", (c) => reais(c.paraVoce)],
    ["Lucro isento sem contabilidade, até", (c) => reais(c.isento)],
  ];

  const passos: [string, string, React.ReactNode][] = [
    ["Na venda", "Receber na conta do CNPJ e emitir a NFS-e", <>Pela tela de <Link href="/operacoes/notas/">Notas fiscais</Link> ou pelo emissor nacional.</>],
    ...(usaProLabore
      ? ([
          [`Até ${vence("esocial")}`, "Informar o pró-labore no eSocial", <><Site url={portal.esocial}>eSocial</Site>. O valor se repete: é conferir e fechar o mês.</>],
          [`Antes de ${vence("darf")}`, "Transmitir a DCTFWeb e pagar o DARF", <><Site url={portal.ecac}>e-CAC</Site>. Se o dia 20 não tiver banco, paga antes. <Lei de="darf" /></>],
        ] as [string, string, React.ReactNode][])
      : []),
    [`Até ${vence("pgdas")}`, "Declarar o PGDAS-D e pagar o DAS", <><Site url={portal.simples}>Portal do Simples</Site>. Informe {reais(r)} ou o que foi vendido de fato, mesmo zero. <Lei de="fatorR" /></>],
    ["Depois de pagar tudo", "Transferir o que sobrou para o seu CPF", <>Anote como distribuição de lucro, separado do pró-labore. <Lei de="lucro" /></>],
  ];

  return (
    <>
      {d.perfil.simples !== "sim" && (
        <div className="notice">
          Este plano só vale se o CNPJ for optante do Simples. Ainda não há essa informação, e o tipo Inova Simples não garante a opção. Confira em <Site url={portal.simples}>Consulta Optantes</Site> e depois marque em Situação.
        </div>
      )}

      <div className="card bloco table-wrap">
        <h3>1. Vale a pena tirar pró-labore?</h3>
        <div className="campos">
          <Texto nome="Faturamento de um mês (R$)" valor={receita} mudar={setReceita} />
          <Escolha nome="Valores de" valor={String(ano)} opcoes={{ "2027": "2027", "2026": "2026" }} mudar={(v) => setAno(Number(v) as Ano)} />
        </div>
        <p>
          {r === 0
            ? "Sem faturamento não há DAS nem motivo para pró-labore. A declaração mensal continua, com zero."
            : usaProLabore
              ? `Com ${reais(r)} por mês, tirar pró-labore de ${reais(p.com.proLabore)} sai ${reais(diferenca)} mais barato que não tirar.`
              : `Com ${reais(r)} por mês, o mais barato é não tirar pró-labore: economia de ${reais(diferenca)}. O pró-labore passa a compensar perto de ${reais(p.virada)} por mês.`}
        </p>
        <table className="t comparativo">
          <thead><tr><th>Por mês</th><th className="num">Sem pró-labore</th><th className="num">Com pró-labore mínimo</th></tr></thead>
          <tbody>{linhas.map(([nome, f]) => <tr key={nome}><td>{nome}</td><td className="num">{f(p.sem)}</td><td className="num">{f(p.com)}</td></tr>)}</tbody>
        </table>
        <p><b>Atenção:</b> sem contabilidade formal, o que você tirar de lucro acima do limite da última linha é renda tributável sua no imposto de renda. Com contabilidade, o lucro apurado é isento. <Lei de="lucro" /></p>
        <p className="nota-rodape">
          O Anexo III exige folha e pró-labore de pelo menos 28% da receita dos 12 meses anteriores (o Fator R), então a mudança não vale de um mês para o outro; nos primeiros meses da empresa a conta usa o que houver. A tabela supõe o mesmo valor por um ano. <Lei de="anexos" /> · <Lei de="fatorR" />
        </p>
        <p className="nota-rodape">
          Salário mínimo de {ano}: {reais(parametros[ano].minimo)} <Lei de="minimo" />. {parametros[ano].tetoConfirmado ? "" : "O teto do INSS de 2027 ainda não saiu. "}
          Imposto na fonte pela tabela de 2026: zero até R$ 5.000 de pró-labore. <Lei de="irrf" /> · <Lei de="inss" />. Contribuir sobre o mínimo conta para a aposentadoria nesse valor.
        </p>
      </div>

      <div className="card bloco">
        <h3>2. Uma vez, antes de começar</h3>
        <ol>
          <li>Preencher o cadastro em Situação com o Cartão CNPJ.</li>
          <li>Confirmar a opção pelo Simples e o CNAE. Licenciar software está no Anexo III ou V, conforme o Fator R. <Lei de="anexos" /></li>
          <li>Abrir a conta bancária do CNPJ e passar os recebimentos (Stripe, AbacatePay, Pix) para ela.</li>
          <li>Ter Gov.br prata ou ouro. Para automatizar, certificado digital e-CNPJ A1.</li>
          <li>Perguntar ao contador o que está em Perguntas ao contador, uma vez, e anotar as respostas.</li>
        </ol>
      </div>

      <div className="card bloco">
        <h3>3. Todo mês</h3>
        <Escolha nome="Mês das vendas" valor={competencia} opcoes={Object.fromEntries(Array.from({ length: 13 }, (_, i) => mesSeguinte(mes, i)).map((m) => [m, mesBR(m)]))} mudar={setCompetencia} />
        <dl className="respostas">
          {passos.map(([quando, o, como]) => <div key={o}><dt>{quando}: {o}</dt><dd>{como}</dd></div>)}
        </dl>
      </div>

      <div className="card bloco">
        <h3>4. Todo ano</h3>
        <dl className="respostas">
          {noSimples(d.perfil, "2026") && <div><dt>Até 31/03/2027: DEFIS de 2026</dt><dd>No <Site url={portal.simples}>Portal do Simples</Site>. Não gera imposto. A partir de 2027 as informações vão dentro do PGDAS-D.</dd></div>}
          <div><dt>Até o fim de maio: seu imposto de renda</dt><dd>Entram o pró-labore e o lucro recebido. Lucro acima de R$ 50 mil no mês tem retenção de 10%. <Lei de="lei15270" /></dd></div>
          <div><dt>Em março de 2027: IBS e CBS</dt><dd>Quem não faz nada continua pagando dentro do DAS.</dd></div>
        </dl>
      </div>

      <div className="card bloco">
        <h3>5. Para não ficar pulando de site</h3>
        <dl className="respostas">
          <div><dt>Hoje</dt><dd>O painel junta as vendas, calcula os valores e mostra datas e links. Declarar e pagar ainda é nos portais.</dd></div>
          <div><dt>Nota fiscal</dt><dd>Dá para emitir pelo painel. Falta o certificado A1 e o município.</dd></div>
          <div><dt>PGDAS-D e DAS</dt><dd>Dá para transmitir e gerar a guia de dentro do painel, pelo serviço pago Integra Contador ou pela API nova, disponível em 01/02/2027. Exige certificado. Custo a confirmar. <Lei de="api" /></dd></div>
          <div><dt>eSocial e DCTFWeb</dt><dd>Só existem se houver pró-labore. Como o valor se repete, são alguns minutos por mês. <Lei de="dctfweb" /></dd></div>
          <div><dt>Pagamento</dt><dd>O DAS e o DARF você paga no banco. O painel não movimenta dinheiro.</dd></div>
        </dl>
      </div>
    </>
  );
}
