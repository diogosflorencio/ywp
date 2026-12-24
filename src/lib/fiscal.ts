// Regras gerais e contas da Central Fiscal. Nada aqui é da situação de uma empresa: isso fica no banco.
// O painel organiza e estima. Quem decide imposto é a pessoa, com o contador.

export type Perfil = {
  abertura: string; // AAAA-MM-DD
  natureza: "" | "inova" | "me" | "epp" | "mei" | "outra";
  cnae: string;
  municipio: string;
  uf: string;
  simples: "desconhecido" | "sim" | "nao";
  simplesDesde: string;
  contaPJ: "desconhecido" | "sim" | "nao";
  certificado: "desconhecido" | "sim" | "nao";
  proLabore: number; // centavos por mês, 0 se não há
  funcionarios: "desconhecido" | "sim" | "nao";
  /** Dados do Cartão CNPJ. Ficam vazios até alguém copiar do documento. */
  cnpj: string;
  razaoSocial: string;
  naturezaJuridica: string;
  porte: string;
  cnaesSecundarios: string;
  inscricaoMunicipal: string;
  cartaoEm: string; // data em que o Cartão CNPJ foi consultado
  regimeReceita: "desconhecido" | "competencia" | "caixa";
};
export const perfilVazio: Perfil = {
  abertura: "", natureza: "", cnae: "", municipio: "", uf: "", simples: "desconhecido", simplesDesde: "",
  contaPJ: "desconhecido", certificado: "desconhecido", proLabore: 0, funcionarios: "desconhecido",
  cnpj: "", razaoSocial: "", naturezaJuridica: "", porte: "", cnaesSecundarios: "", inscricaoMunicipal: "", cartaoEm: "", regimeReceita: "desconhecido",
};
export const naturezas: Record<string, string> = { "": "Não informada", inova: "Inova Simples (I.S.)", me: "Microempresa", epp: "Empresa de pequeno porte", mei: "MEI", outra: "Outra" };

export type Base = "fato" | "inferencia" | "decisao";
export const bases: Record<Base, string> = { fato: "Fato", inferencia: "Inferência", decisao: "Decisão contábil" };

export const situacoes = {
  desconhecida: "Situação desconhecida",
  pendente: "Pendente",
  cumprida: "Cumprido",
  regularizada: "Regularizado",
  nao_aplicavel: "Não aplicável",
  aguardando: "Aguardando validação contábil",
} as const;
export type Situacao = keyof typeof situacoes;
/** "próximo" e "vencido" saem da data, só para o que a pessoa marcou como pendente. */
export type SituacaoVista = Situacao | "proximo" | "vencido";
export const situacoesVistas: Record<SituacaoVista, string> = { ...situacoes, proximo: "Próximo do vencimento", vencido: "Vencido" };

export type Registro = {
  obrigacao: string;
  competencia: string;
  situacao: Situacao;
  base: Base;
  valorEstimado: number | null;
  valorEfetivo: number | null;
  observacao: string;
  validadoPor: string;
  validadoEm: string;
};

export type Fonte = { titulo: string; url: string };
const lc123: Fonte = { titulo: "Lei Complementar 123/2006", url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm" };
const cgsn140: Fonte = { titulo: "Resolução CGSN 140/2018", url: "https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=92278" };
const in2237: Fonte = { titulo: "IN RFB 2.237/2024", url: "https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=141910" };
const lei15270: Fonte = { titulo: "Lei 15.270/2025", url: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm" };
const multas2026: Fonte = { titulo: "Simples Nacional: multas de atraso a partir de 2026", url: "https://www8.receita.fazenda.gov.br/SimplesNacional/Noticias/NoticiaCompleta.aspx?id=1e17613a-4a08-4ba0-9a7d-550e833f3e13" };
const reforma2027: Fonte = { titulo: "Receita Federal: regras do Simples para 2027", url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/cgsn-atualiza-regras-do-simples-nacional-para-adequacao-a-reforma-tributaria-do-consumo" };
const lc238: Fonte = { titulo: "Lei Complementar 238/2026", url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm" };
const portalSimples: Fonte = { titulo: "Portal do Simples Nacional", url: "https://www8.receita.fazenda.gov.br/SimplesNacional/" };
const nfseNacional: Fonte = { titulo: "Receita Federal: NFS-e nacional no Simples", url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/simples-nacional-nfs-e-nacional-sera-obrigatoria-para-me-e-epp-a-partir-de-1o-de-novembro-de-2026" };
const nfsePortal: Fonte = { titulo: "Portal da NFS-e", url: "https://www.gov.br/nfse/pt-br" };
const ecac: Fonte = { titulo: "e-CAC", url: "https://cav.receita.fazenda.gov.br/" };
const esocial: Fonte = { titulo: "eSocial", url: "https://www.gov.br/esocial/pt-br" };
const redesim: Fonte = { titulo: "Redesim", url: "https://www.gov.br/empresas-e-negocios/pt-br/redesim" };
const cfc: Fonte = { titulo: "Conselho Federal de Contabilidade", url: "https://cfc.org.br/" };
const carne: Fonte = { titulo: "Carnê-leão", url: "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/carne-leao" };

export type Obrigacao = {
  chave: string;
  nome: string;
  finalidade: string;
  periodicidade: "mensal" | "anual" | "eventual";
  /** "pf" é o que recai sobre a pessoa, não sobre o CNPJ. */
  quemDeve: "pj" | "pf";
  depende: string[];
  vencimento: string;
  orgao: string;
  portal: Fonte;
  passos: string[];
  custo: string;
  atraso: string;
  sozinho: "sim" | "com apoio" | "não";
  contador: string;
  automacao: "total" | "parcial" | "não";
  api: string;
  certificado: string;
  govbr: string;
  procuracao: string;
  externo: string;
  fonte: Fonte;
  base: string;
  vigencia: string;
  /** Data em que o texto oficial foi lido. Vazio: a confirmar. */
  verificado: string;
  validar: string;
};

const o = (x: Obrigacao) => x;
export const obrigacoes: Obrigacao[] = [
  o({ chave: "pgdas", nome: "PGDAS-D", finalidade: "Declarar a receita do mês no Simples Nacional e gerar o DAS.", periodicidade: "mensal", quemDeve: "pj", depende: ["Simples Nacional", "Obrigatória mesmo com faturamento zero"], vencimento: "Dia 20 do mês seguinte (próximo dia útil se não houver expediente)", orgao: "Receita Federal / CGSN", portal: portalSimples, passos: ["Entrar no Portal do Simples com certificado, código de acesso ou Gov.br", "Abrir PGDAS-D e escolher o período", "Informar a receita do mês, mesmo que zero", "Conferir, transmitir e guardar o recibo"], custo: "Sem taxa para declarar", atraso: "2% ao mês sobre os tributos informados, até 20%, com mínimo de R$ 50 por mês. Metade se entregue antes de o fisco cobrar, sem ficar abaixo do mínimo.", sozinho: "sim", contador: "Não é exigido", automacao: "parcial", api: "Só pelo Integra Contador (Serpro, pago)", certificado: "Opcional", govbr: "Sim, ou código de acesso", procuracao: "Só para terceiros", externo: "Não", fonte: lc123, base: "LC 123/2006, art. 18 § 15-A e art. 38-A (redação da LC 214/2025)", vigencia: "Desde 2026 a multa corre a partir do dia seguinte ao prazo. Para competências até 11/2025, a partir de abril do ano seguinte.", verificado: "2026-12-24", validar: "Como o fisco trata competências antigas entregues só agora." }),
  o({ chave: "das", nome: "DAS", finalidade: "Guia única com os impostos do Simples sobre a receita do mês.", periodicidade: "mensal", quemDeve: "pj", depende: ["Simples Nacional", "Depende de faturamento"], vencimento: "Dia 20 do mês seguinte (próximo dia útil se não houver expediente)", orgao: "Receita Federal / CGSN", portal: portalSimples, passos: ["Transmitir o PGDAS-D", "Gerar o DAS", "Pagar e guardar o comprovante"], custo: "Alíquota efetiva do anexo sobre a receita. Zero sem receita.", atraso: "Multa de 0,33% ao dia até 20%. Juros Selic do mês seguinte ao vencimento até o mês anterior ao pagamento, e 1% no mês do pagamento. Débito pode ir para a dívida ativa e excluir do Simples.", sozinho: "sim", contador: "Não é exigido", automacao: "parcial", api: "Só pelo Integra Contador (Serpro, pago)", certificado: "Opcional", govbr: "Sim, ou código de acesso", procuracao: "Só para terceiros", externo: "Não", fonte: lc123, base: "Resolução CGSN 140/2018, art. 40. LC 123/2006, art. 35. Lei 9.430/1996, art. 61", vigencia: "Em vigor", verificado: "2026-12-24", validar: "" }),
  o({ chave: "defis", nome: "DEFIS", finalidade: "Declaração anual de informações da empresa do Simples.", periodicidade: "anual", quemDeve: "pj", depende: ["Simples Nacional", "Obrigatória mesmo com faturamento zero"], vencimento: "31 de março do ano seguinte. A de 2026 vence em 31/03/2027.", orgao: "Receita Federal / CGSN", portal: portalSimples, passos: ["Entrar no PGDAS-D", "Abrir DEFIS e escolher o ano", "Informar dados da empresa e dos sócios, inclusive se ficou inativa", "Transmitir e guardar o recibo"], custo: "Sem taxa", atraso: "2% ao mês sobre os tributos informados, até 20%, com mínimo de R$ 200.", sozinho: "sim", contador: "Não é exigido", automacao: "parcial", api: "Integra Contador (pago)", certificado: "Opcional", govbr: "Sim, ou código de acesso", procuracao: "Só para terceiros", externo: "Não", fonte: lc123, base: "LC 123/2006, arts. 25 e 38. Resolução CGSN 140/2018, art. 72", vigencia: "A partir das informações de 2027 passa a ser prestada dentro do PGDAS-D (Resolução CGSN 190/2026)", verificado: "2026-12-24", validar: "Regra de entrega das informações de 2027 em diante." }),
  o({ chave: "nfse", nome: "NFS-e", finalidade: "Documentar cada venda de serviço.", periodicidade: "eventual", quemDeve: "pj", depende: ["Depende de faturamento", "Regra municipal e nacional"], vencimento: "Na prestação do serviço", orgao: "Prefeitura / Emissor Nacional", portal: nfsePortal, passos: ["Confirmar o código do serviço e o município", "Emitir pelo portal ou pela API nacional", "Enviar ao cliente e guardar o XML"], custo: "Emissor nacional sem taxa. Certificado A1 para emitir por API.", atraso: "Penalidade municipal e receita sem documento.", sozinho: "sim", contador: "Não é exigido", automacao: "total", api: "Sim, API nacional da NFS-e", certificado: "Sim, para a API", govbr: "Sim, para o portal", procuracao: "Só para terceiros", externo: "Certificado digital", fonte: nfseNacional, base: "Resolução CGSN 191/2026", vigencia: "Obrigatória pelo emissor nacional para ME e EPP do Simples desde 01/11/2026", verificado: "", validar: "Se vale para o seu tipo de CNPJ e qual o código do serviço (SaaS)." }),
  o({ chave: "escrituracao", nome: "Escrituração e livro caixa", finalidade: "Registrar o movimento da empresa e permitir distribuir lucro com segurança.", periodicidade: "anual", quemDeve: "pj", depende: ["Depende de movimentação financeira"], vencimento: "Fechamento do ano", orgao: "Própria empresa", portal: cfc, passos: ["Guardar extratos da conta PJ e comprovantes", "Manter o livro caixa em dia", "Pedir balanço se for distribuir lucro acima da presunção"], custo: "Livro caixa sem custo. Contabilidade completa: honorário.", atraso: "Perde a isenção do lucro acima da presunção e dificulta defesa em fiscalização.", sozinho: "com apoio", contador: "Balanço e demonstrações são assinados por contador", automacao: "parcial", api: "Não", certificado: "Não", govbr: "Não", procuracao: "Não", externo: "Contador, se houver balanço", fonte: lc123, base: "LC 123/2006, arts. 14, 26 § 2º e 27", vigencia: "Em vigor", verificado: "", validar: "O que o contador considera obrigatório no seu caso." }),
  o({ chave: "esocial", nome: "eSocial (pró-labore ou funcionários)", finalidade: "Informar remunerações à previdência.", periodicidade: "mensal", quemDeve: "pj", depende: ["Depende de pró-labore", "Depende de funcionários"], vencimento: "Dia 15 do mês seguinte (próximo dia útil). A confirmar no manual vigente.", orgao: "Governo federal", portal: esocial, passos: ["Cadastrar sócio ou empregado", "Lançar a folha do mês", "Fechar o período"], custo: "Sem taxa para transmitir", atraso: "Multas trabalhistas e previdenciárias.", sozinho: "com apoio", contador: "Não é exigido, mas o erro custa caro", automacao: "parcial", api: "Web service com certificado", certificado: "Para API", govbr: "Sim, no módulo web simplificado", procuracao: "Só para terceiros", externo: "Não", fonte: esocial, base: "Decreto 8.373/2014", vigencia: "Em vigor", verificado: "", validar: "Prazo e obrigatoriedade sem pró-labore." }),
  o({ chave: "dctfweb", nome: "DCTFWeb e EFD-Reinf", finalidade: "Confessar contribuições e retenções e gerar o DARF previdenciário.", periodicidade: "mensal", quemDeve: "pj", depende: ["Depende de pró-labore", "Depende de funcionários", "Retenções em notas"], vencimento: "Último dia útil do mês seguinte. O pagamento tem prazo próprio, a confirmar.", orgao: "Receita Federal", portal: ecac, passos: ["Fechar eSocial e Reinf", "Abrir DCTFWeb no e-CAC", "Transmitir e pagar o DARF"], custo: "INSS de 11% sobre o pró-labore nos Anexos III e V", atraso: "Multa por atraso e juros sobre a contribuição.", sozinho: "com apoio", contador: "Não é exigido", automacao: "parcial", api: "Integra Contador (pago)", certificado: "Depende do acesso", govbr: "Sim, nível prata ou ouro", procuracao: "Só para terceiros", externo: "Não", fonte: in2237, base: "IN RFB 2.237/2024, art. 6º, com a redação da IN RFB 2.248/2025", vigencia: "Em vigor", verificado: "2026-12-24", validar: "Se há declaração sem movimento a entregar." }),
  o({ chave: "municipal", nome: "Alvará e taxas municipais", finalidade: "Autorizar o funcionamento no endereço.", periodicidade: "anual", quemDeve: "pj", depende: ["Exigência municipal"], vencimento: "Definido pela prefeitura", orgao: "Prefeitura", portal: redesim, passos: ["Consultar a prefeitura do CNPJ", "Verificar inscrição municipal, dispensa de alvará e taxas", "Guardar o documento e a data de renovação"], custo: "Varia por município. Atividade de baixo risco pode ser dispensada.", atraso: "Multa municipal e bloqueio da inscrição.", sozinho: "sim", contador: "Não é exigido", automacao: "não", api: "Não há padrão", certificado: "Não", govbr: "Depende", procuracao: "Não", externo: "Não", fonte: redesim, base: "Código tributário do município", vigencia: "Depende do município", verificado: "", validar: "Regra do seu município." }),
  o({ chave: "certificado", nome: "Certificado digital e-CNPJ", finalidade: "Assinar notas pela API e acessar serviços.", periodicidade: "anual", quemDeve: "pj", depende: ["Opcional sem emissão automática"], vencimento: "Um ano depois da compra", orgao: "Certificadora ICP-Brasil", portal: { titulo: "ICP-Brasil", url: "https://www.gov.br/iti/pt-br" }, passos: ["Comprar o A1 em uma certificadora", "Validar por vídeo ou presencialmente", "Instalar no painel com scripts/certificado.ps1"], custo: "Cerca de R$ 90 a R$ 275 por ano", atraso: "Emissão automática para.", sozinho: "sim", contador: "Não", automacao: "não", api: "Não", certificado: "É o próprio", govbr: "Não", procuracao: "Não", externo: "Certificadora", fonte: nfsePortal, base: "MP 2.200-2/2001", vigencia: "Em vigor", verificado: "", validar: "Preço na hora da compra." }),
  o({ chave: "pendencias", nome: "Consulta de pendências e DTE-SN", finalidade: "Ver o que o fisco já registrou e ler as intimações.", periodicidade: "mensal", quemDeve: "pj", depende: ["Recomendada sempre"], vencimento: "Sem prazo legal. Intimação não lida passa a valer sozinha.", orgao: "Receita Federal", portal: ecac, passos: ["Entrar no e-CAC como CNPJ", "Abrir Situação Fiscal e a caixa postal", "No Portal do Simples, abrir o DTE-SN", "Salvar o relatório aqui como comprovante"], custo: "Sem taxa", atraso: "Perde prazo de defesa e de redução de multa.", sozinho: "sim", contador: "Não", automacao: "parcial", api: "Integra Contador (pago)", certificado: "Opcional", govbr: "Sim, nível prata ou ouro", procuracao: "Só para terceiros", externo: "Não", fonte: ecac, base: "LC 123/2006, art. 16 §§ 1º-A a 1º-D", vigencia: "Em vigor", verificado: "", validar: "" }),
  o({ chave: "carneleao", nome: "Carnê-leão (pessoa física)", finalidade: "Imposto mensal de quem recebe de outras pessoas no CPF.", periodicidade: "mensal", quemDeve: "pf", depende: ["Depende do que for classificado como receita da pessoa física"], vencimento: "Último dia útil do mês seguinte", orgao: "Receita Federal", portal: carne, passos: ["Lançar os recebimentos no carnê-leão web", "Gerar o DARF, se houver imposto", "Levar os dados para a declaração anual"], custo: "Tabela progressiva, somando a outra renda", atraso: "Multa de 0,33% ao dia até 20%, mais juros Selic.", sozinho: "sim", contador: "Não é exigido", automacao: "parcial", api: "Não", certificado: "Não", govbr: "Sim", procuracao: "Só para terceiros", externo: "Não", fonte: carne, base: "Lei 7.713/1988, art. 8º", vigencia: "Em vigor, com a tabela nova da Lei 15.270/2025", verificado: "", validar: "Se o que entrou no CPF é renda da pessoa ou receita da empresa." }),
  o({ chave: "irpf", nome: "IRPF (pessoa física)", finalidade: "Declaração anual do sócio.", periodicidade: "anual", quemDeve: "pf", depende: ["Limites de obrigatoriedade do ano"], vencimento: "Fim de maio do ano seguinte (confirmar no edital do ano)", orgao: "Receita Federal", portal: carne, passos: ["Reunir informes, carnê-leão e lucros recebidos", "Declarar as quotas da empresa em bens", "Transmitir e guardar o recibo"], custo: "Conforme a renda. Lucros acima de R$ 50 mil no mês, de uma mesma empresa, têm retenção de 10% desde 2026, inclusive no Simples segundo a Receita.", atraso: "Multa mínima e 1% ao mês sobre o imposto.", sozinho: "sim", contador: "Não é exigido", automacao: "não", api: "Não", certificado: "Não", govbr: "Sim", procuracao: "Só para terceiros", externo: "Não", fonte: lei15270, base: "Lei 9.250/1995 e Lei 15.270/2025", vigencia: "Em vigor", verificado: "", validar: "Prazo de cada ano." }),
];
export const obrigacaoDe = (chave: string) => obrigacoes.find((x) => x.chave === chave);

export function aplica(ob: Obrigacao, p: Perfil): "sim" | "não" | "a confirmar" {
  // MEI declara pela DASN-SIMEI. Inova Simples não define regime: quem define é a opção pelo Simples.
  if (["pgdas", "das", "defis"].includes(ob.chave) && p.natureza === "mei") return "não";
  if (["pgdas", "das", "defis"].includes(ob.chave)) return p.simples === "sim" ? "sim" : p.simples === "nao" ? "não" : "a confirmar";
  if (ob.chave === "esocial" || ob.chave === "dctfweb") return p.proLabore > 0 || p.funcionarios === "sim" ? "sim" : "a confirmar";
  if (ob.chave === "pendencias") return "sim";
  return "a confirmar";
}

/* ---------- datas ---------- */

export const mesSeguinte = (mes: string, n = 1) => {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
};
const iso = (d: Date) => d.toISOString().slice(0, 10);
const dia = (a: number, m: number, d: number) => new Date(Date.UTC(a, m - 1, d));

/** Páscoa pelo algoritmo de Meeus. Carnaval, Sexta-feira Santa e Corpus Christi saem dela. */
function pascoa(a: number) {
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const l = i - ((a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7);
  const mes = 3 + Math.floor((l + 40) / 44);
  return dia(a, mes, l + 28 - 31 * Math.floor(mes / 4));
}

/** Dias sem expediente bancário no país. Feriado estadual e municipal não entra: depende do endereço. */
export function semExpediente(a: number): Set<string> {
  const p = pascoa(a).getTime();
  const movel = [-48, -47, -2, 60].map((n) => iso(new Date(p + n * 86400_000)));
  const fixos = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "12-25", "12-31", ...(a >= 2024 ? ["11-20"] : [])];
  return new Set([...movel, ...fixos.map((x) => `${a}-${x}`)]);
}
const util = (d: Date) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6 && !semExpediente(d.getUTCFullYear()).has(iso(d));
const andar = (d: Date, passo: 1 | -1) => {
  while (!util(d)) d.setUTCDate(d.getUTCDate() + passo);
  return iso(d);
};

/** Vencimento de uma competência (AAAA-MM, ou AAAA nas anuais), com os feriados nacionais. */
export function vencimento(chave: string, competencia: string): string | null {
  // de 2027 em diante a DEFIS deixa de ser uma declaração à parte
  if (chave === "defis") return Number(competencia) >= 2027 ? null : `${Number(competencia) + 1}-03-31`;
  if (chave === "irpf") return `${Number(competencia) + 1}-05-31`;
  if (!/^\d{4}-\d{2}$/.test(competencia)) return null;
  const [a, m] = mesSeguinte(competencia).split("-").map(Number) as [number, number];
  if (chave === "pgdas" || chave === "das") return andar(dia(a, m, 20), 1);
  // o DARF do pró-labore antecipa, ao contrário do DAS (Lei 10.666, art. 4º)
  if (chave === "darf") return andar(dia(a, m, 20), -1);
  if (chave === "esocial") return andar(dia(a, m, 15), 1);
  if (chave === "dctfweb" || chave === "carneleao") return andar(dia(a, m + 1, 0), -1);
  return null;
}

export const diasEntre = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86400_000);

export function situacaoVista(r: Registro | undefined, vence: string | null, hoje: string): SituacaoVista {
  const s = r?.situacao ?? "desconhecida";
  if (s !== "pendente" || !vence) return s;
  if (vence < hoje) return "vencido";
  return diasEntre(hoje, vence) <= 15 ? "proximo" : "pendente";
}

/** Competências mensais desde a abertura (ou desde janeiro do ano, se não informada) até o mês atual. */
export function competencias(perfil: Perfil, hoje: string): string[] {
  const inicio = /^\d{4}-\d{2}/.test(perfil.abertura) ? perfil.abertura.slice(0, 7) : `${hoje.slice(0, 4)}-01`;
  const lista: string[] = [];
  for (let m = inicio; m <= hoje.slice(0, 7) && lista.length < 240; m = mesSeguinte(m)) lista.push(m);
  return lista;
}

/** Se a competência (AAAA-MM ou AAAA) já é do Simples. Sem a data da opção, não dá para excluir nada. */
export const noSimples = (p: Perfil, competencia: string) => !p.simplesDesde || competencia >= p.simplesDesde.slice(0, competencia.length);

/** Competências mensais que podem ter PGDAS-D. */
export const mesesDoSimples = (p: Perfil, hoje: string) => competencias(p, hoje).filter((m) => noSimples(p, m));

/* ---------- multas e impostos (estimativas, em centavos) ---------- */

export const mesesDeAtraso = (vence: string, hoje: string) => {
  if (hoje <= vence) return 0;
  const [a1, m1, d1] = vence.split("-").map(Number) as [number, number, number];
  const [a2, m2, d2] = hoje.split("-").map(Number) as [number, number, number];
  return (a2 - a1) * 12 + (m2 - m1) + (d2 > d1 ? 1 : 0);
};

/** Multa de declaração atrasada: 2% ao mês até 20%, com piso. Metade se espontânea, nunca abaixo do piso. */
export function multaDeclaracao(chave: "pgdas" | "defis", tributos: number, vence: string, hoje: string) {
  const meses = mesesDeAtraso(vence, hoje);
  const piso = chave === "pgdas" ? 5000 : 20000;
  if (!meses) return { meses: 0, cheia: 0, espontanea: 0 };
  const bruta = Math.round(tributos * Math.min(0.2, 0.02 * meses));
  return { meses, cheia: Math.max(piso, bruta), espontanea: Math.max(piso, Math.round(bruta / 2)) };
}

/** Guia paga com atraso. A Selic muda todo mês: aqui ela é uma hipótese informada por quem simula. */
export function encargosDaGuia(valor: number, vence: string, hoje: string, selicMes = 1) {
  if (hoje <= vence || valor <= 0) return { multa: 0, juros: 0 };
  // Lei 9.430, art. 61 § 3º: Selic a partir do mês seguinte ao vencimento e 1% no mês do pagamento
  const meses = (Number(hoje.slice(0, 4)) - Number(vence.slice(0, 4))) * 12 + Number(hoje.slice(5, 7)) - Number(vence.slice(5, 7));
  return {
    multa: Math.round(valor * Math.min(0.2, 0.0033 * diasEntre(vence, hoje))),
    juros: meses > 0 ? Math.round((valor * (selicMes * (meses - 1) + 1)) / 100) : 0,
  };
}

type Faixa = [limite: number, aliquota: number, deduzir: number];
export const anexos: Record<"III" | "V", Faixa[]> = {
  III: [[180000, 6, 0], [360000, 11.2, 9360], [720000, 13.5, 17640], [1800000, 16, 35640], [3600000, 21, 125640], [4800000, 33, 648000]],
  V: [[180000, 15.5, 0], [360000, 18, 4500], [720000, 19.5, 9900], [1800000, 20.5, 17100], [3600000, 23, 62100], [4800000, 30.5, 540000]],
};

/** Alíquota efetiva do anexo para a receita dos últimos 12 meses, em centavos. */
export function aliquotaEfetiva(anexo: "III" | "V", rbt12: number) {
  const reais = rbt12 / 100;
  const faixa = anexos[anexo].find(([limite]) => reais <= limite);
  if (!faixa) return null;
  const [, nominal, deduzir] = faixa;
  return { nominal, efetiva: reais > 0 ? ((reais * nominal) / 100 - deduzir) / reais * 100 : nominal };
}

export type Cenario = { receita: number; estornos: number; taxas: number; despesas: number; proLabore: number; regime: "III" | "V" | "fator" | "cpf"; aliquotaCPF: number; custosCNPJ: number };

/** Um mês repetido por doze: o bastante para comparar, sem parecer apuração. */
export function simular(c: Cenario) {
  const base = Math.max(0, c.receita - c.estornos); // taxa de gateway não reduz a base
  const fatorR = base > 0 ? c.proLabore / base : 0;
  const anexo = c.regime === "fator" ? (fatorR >= 0.28 ? "III" : "V") : c.regime;
  const aliq = anexo === "cpf" ? { nominal: c.aliquotaCPF, efetiva: c.aliquotaCPF } : aliquotaEfetiva(anexo, base * 12);
  const imposto = aliq ? Math.round((base * aliq.efetiva) / 100) : 0;
  const inss = anexo === "cpf" ? 0 : Math.round(c.proLabore * 0.11);
  const fixos = anexo === "cpf" ? 0 : c.custosCNPJ;
  const lucro = base - c.taxas - c.despesas;
  return {
    anexo, fatorR, base, imposto, inss, fixos, lucro,
    nominal: aliq?.nominal ?? 0,
    efetiva: aliq?.efetiva ?? 0,
    acimaDoLimite: !aliq,
    recebido: base - c.taxas,
    // o pró-labore vai para o sócio: não é gasto perdido, mas sai do caixa da empresa
    resultado: lucro - imposto - inss - fixos,
  };
}

/* ---------- receitas: quem recebeu e como classificar ---------- */

export type Titular = "" | "cpf" | "cnpj";
export type Classe = "" | "pf" | "pj" | "nao_receita";
export const titulares: Record<Titular, string> = { "": "Não informado", cpf: "CPF", cnpj: "CNPJ" };
export const classes: Record<Classe, string> = { "": "Sem classificação", pf: "Receita da pessoa física", pj: "Faturamento do CNPJ", nao_receita: "Não é receita" };

export type Regra = { id: number; sistema: string; metodo: string; gateway?: string; de: string; ate: string; titular: Titular; classe: Classe; validadoPor: string; observacao: string; ativa: boolean };
export type Ajuste = { pagamentoId: string; titular: Titular; classe: Classe; validadoPor: string; observacao: string };
export type Lancamento = { id: number; data: string; valor: number; descricao: string; meio: "pix" | "transferencia" | "outro"; sistema: string; titular: Titular; tipo: "venda" | "transferencia_propria" | "outro"; pagamentoId: string; anulado: boolean };
export type Pago = { id: string; sistema: string; data: string; valor: number; estornado: number; taxa: number | null; metodo: string; gateway?: string; cliente: string; documento: string | null; nota: string | null };

/** `receita` é o valor cobrado menos estornos: a receita bruta da LC 123, art. 3º § 1º. Taxa de gateway não sai. */
export type Entrada = Pago & { receita: number; titular: Titular; classe: Classe; validadoPor: string; origem: "sistema" | "lancamento" };

export const mesLocal = (quando: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(quando) ? quando.slice(0, 7) : new Date(quando).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }).slice(0, 7);

/**
 * Junta pagamentos dos sistemas e lançamentos feitos à mão, sem repetir. Nada é classificado sozinho:
 * só o que a pessoa disse, por regra ou pagamento a pagamento. Transferência própria nunca é receita.
 */
export function entradas(pagos: Pago[], lancamentos: Lancamento[], regras: Regra[], ajustes: Ajuste[]): Entrada[] {
  const porId = new Map(ajustes.map((a) => [a.pagamentoId, a]));
  const ativas = regras.filter((r) => r.ativa).sort((a, b) => a.id - b.id);
  const classificar = (p: Pago, origem: Entrada["origem"], titularDeOrigem: Titular, fixa?: Classe): Entrada => {
    const dia = new Date(p.data).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
    let titular = titularDeOrigem;
    let classe: Classe = "";
    let validadoPor = "";
    for (const r of ativas) {
      if ((r.sistema && r.sistema !== p.sistema) || (r.metodo && r.metodo !== p.metodo) || (r.gateway && r.gateway !== p.gateway) || (r.de && dia < r.de) || (r.ate && dia > r.ate)) continue;
      if (r.titular) titular = r.titular;
      if (r.classe) [classe, validadoPor] = [r.classe, r.validadoPor];
    }
    const a = porId.get(p.id);
    if (a?.titular) titular = a.titular;
    if (a?.classe) [classe, validadoPor] = [a.classe, a.validadoPor];
    if (fixa) classe = fixa;
    return { ...p, receita: p.valor - p.estornado, titular, classe, validadoPor, origem };
  };
  const conhecidos = new Set(pagos.map((p) => p.id));
  return [
    ...pagos.map((p) => classificar(p, "sistema", "")),
    ...lancamentos
      .filter((l) => !l.anulado && !(l.pagamentoId && conhecidos.has(l.pagamentoId)))
      .map((l) =>
        classificar(
          { id: `lanc:${l.id}`, sistema: l.sistema, data: `${l.data}T12:00:00Z`, valor: l.valor, estornado: 0, taxa: null, metodo: l.meio, gateway: "", cliente: l.descricao, documento: null, nota: null },
          "lancamento",
          l.titular,
          l.tipo === "transferencia_propria" ? "nao_receita" : undefined
        )
      ),
  ].sort((a, b) => b.data.localeCompare(a.data));
}

export function totais(lista: Entrada[]) {
  const t = { bruto: 0, estornos: 0, taxas: 0, receita: 0, pf: 0, pj: 0, semClasse: 0, naoReceita: 0, semTitular: 0 };
  for (const e of lista) {
    if (e.classe === "nao_receita") {
      t.naoReceita += e.receita;
      continue;
    }
    t.bruto += e.valor;
    t.estornos += e.estornado;
    t.taxas += e.taxa ?? 0;
    t.receita += e.receita;
    if (e.classe === "pf") t.pf += e.receita;
    else if (e.classe === "pj") t.pj += e.receita;
    else t.semClasse += e.receita;
    if (!e.titular) t.semTitular += e.receita;
  }
  return t;
}

export type MesFiscal = {
  mes: string;
  faturamento: "desconhecido" | "com" | "sem";
  movimentacao: "desconhecido" | "com" | "sem";
  atividade: "desconhecido" | "ativa" | "inativa";
  observacao: string;
  validadoPor: string;
};

/**
 * O que cada competência custaria se as declarações do Simples estiverem em atraso.
 * A: CNPJ sem faturamento. B: tudo que entrou e não foi marcado como não receita é do CNPJ.
 */
export function retroativo(lista: Entrada[], meses: string[], hoje: string, aliquota = 6, selicMes = 1) {
  return meses
    .filter((mes) => mes < hoje.slice(0, 7))
    .map((mes) => {
      const receita = lista.filter((e) => mesLocal(e.data) === mes && e.classe !== "nao_receita").reduce((a, e) => a + e.receita, 0);
      const vence = vencimento("pgdas", mes)!;
      const imposto = Math.round((receita * aliquota) / 100);
      const atrasado = hoje > vence;
      // até 11/2025 a multa da declaração só começava em abril do ano seguinte
      const inicioDaMulta = mes < "2025-12" ? `${Number(mes.slice(0, 4)) + 1}-03-31` : vence;
      const semReceita = multaDeclaracao("pgdas", 0, inicioDaMulta, hoje);
      const comReceita = multaDeclaracao("pgdas", imposto, inicioDaMulta, hoje);
      const guia = encargosDaGuia(imposto, vence, hoje, selicMes);
      return {
        mes, vence, atrasado, receita,
        a: { multa: semReceita.espontanea, total: semReceita.espontanea },
        b: { imposto, multaDeclaracao: comReceita.espontanea, multaGuia: guia.multa, juros: guia.juros, total: imposto + comReceita.espontanea + guia.multa + guia.juros },
      };
    });
}

/* ---------- riscos ---------- */

export type Risco = { nivel: "potencial" | "confirmado"; titulo: string; detalhe: string; fazer: string };

export function riscos(d: { perfil: Perfil; registros: Registro[]; entradas: Entrada[]; hoje: string }): Risco[] {
  const { perfil, registros, entradas: lista, hoje } = d;
  const r: Risco[] = [];
  const potencial = (titulo: string, detalhe: string, fazer: string) => r.push({ nivel: "potencial", titulo, detalhe, fazer });
  for (const x of registros) {
    const vence = vencimento(x.obrigacao, x.competencia);
    if (situacaoVista(x, vence, hoje) !== "vencido") continue;
    r.push({ nivel: x.base === "fato" ? "confirmado" : "potencial", titulo: `${obrigacaoDe(x.obrigacao)?.nome ?? x.obrigacao} de ${x.competencia} vencida`, detalhe: `Venceu em ${vence!.split("-").reverse().join("/")} e está marcada como pendente.`, fazer: "Transmitir ou pagar no portal oficial e anexar o comprovante." });
  }
  if (!perfil.abertura) potencial("Data de abertura não informada", "Sem ela não dá para saber quantas declarações eram devidas.", "Copiar do Cartão CNPJ.");
  if (!perfil.natureza) potencial("Tipo do CNPJ não informado", "Inova Simples, MEI e ME têm regras diferentes.", "Copiar a natureza do Cartão CNPJ.");
  if (perfil.simples === "desconhecido") potencial("Regime tributário desconhecido", "As obrigações mensais dependem dele.", "Consultar Optantes no Portal do Simples.");
  if (perfil.natureza === "inova" && perfil.contaPJ !== "sim") potencial("Inova Simples sem conta PJ confirmada", "A lei manda abrir conta bancária da empresa (art. 65-A, § 6º).", "Abrir a conta ou registrar que já existe.");
  if (perfil.natureza === "inova" || perfil.natureza === "mei") {
    const limite = limiteMEI(Number(hoje.slice(0, 4)));
    const noAno = totais(lista.filter((e) => e.classe === "pj" && mesLocal(e.data).startsWith(hoje.slice(0, 4)))).receita;
    if (noAno > 0.8 * limite) potencial("Perto do limite de receita", `O limite de referência é o do MEI, R$ ${(limite / 100).toLocaleString("pt-BR")} por ano.`, "Falar com o contador sobre migrar de porte.");
  }
  if (perfil.natureza === "inova" && perfil.simples !== "sim") potencial("Inova Simples não define o regime de impostos", "A lei permite vender de forma experimental até o limite do MEI (art. 65-A, § 10), mas o tipo do CNPJ não diz se há opção pelo Simples.", "Conferir em Consulta Optantes e perguntar ao contador como declarar.");
  if (perfil.natureza === "mei") potencial("MEI não é coberto por este calendário", "MEI paga o DAS fixo e entrega a DASN-SIMEI, que o painel não controla.", "Acompanhar no Portal do Empreendedor.");
  if (perfil.simplesDesde && competencias(perfil, hoje).some((m) => !noSimples(perfil, m)))
    potencial("Período anterior ao Simples sem conferência", `Antes de ${perfil.simplesDesde.split("-").reverse().join("/")} valem as obrigações do outro regime, que este painel não calcula.`, "Levar ao contador a data de abertura e o regime que valia antes.");
  const t = totais(lista);
  if (t.semClasse > 0) potencial("Receitas sem classificação fiscal", `${lista.filter((e) => !e.classe).length} entradas ainda não dizem se são da pessoa ou da empresa.`, "Classificar em Receitas, com o contador.");
  const semNota = lista.filter((e) => e.classe === "pj" && e.origem === "sistema" && e.receita > 0 && e.data >= "2026-11-01" && !["emitida", "cancelada"].includes(e.nota ?? ""));
  if (semNota.length) potencial("Faturamento do CNPJ sem nota", `${semNota.length} pagamentos desde 01/11/2026 classificados como da empresa e sem NFS-e emitida.`, "Conferir a obrigação de emitir e usar a tela de Notas fiscais.");
  if (perfil.municipio === "") potencial("Pendências municipais desconhecidas", "Sem o município não dá para conferir alvará, taxas e ISS.", "Informar o município e consultar a prefeitura.");
  potencial("Baixa do CNPJ não apaga dívidas", "Multas e impostos passam para o titular.", "Antes de encerrar, zerar as pendências no e-CAC.");
  return r;
}

export const limiteMEI = (ano: number) => (ano >= 2028 ? 14_000_000 : 8_100_000);

/* ---------- pró-labore: o plano de quem fatura com software ---------- */

/** Valores por ano, em centavos. O teto do INSS de 2027 ainda não saiu: vale o de 2026 até lá. */
export const parametros = {
  2026: { minimo: 162_100, teto: 847_555, tetoConfirmado: true },
  2027: { minimo: 174_300, teto: 847_555, tetoConfirmado: false },
} as const;
export type Ano = keyof typeof parametros;

/** Imposto de renda na fonte sobre o pró-labore em 2026, com o desconto simplificado e a redução da Lei 15.270. */
export function irrfMensal(bruto: number, inss: number) {
  const base = bruto - Math.max(inss, 60_720);
  const [aliquota, deduzir] = base <= 242_880 ? [0, 0] : base <= 282_665 ? [7.5, 18_216] : base <= 375_105 ? [15, 39_416] : base <= 466_468 ? [22.5, 67_549] : [27.5, 90_873];
  const imposto = Math.max(0, Math.round((base * aliquota) / 100) - deduzir);
  const reducao = bruto <= 500_000 ? imposto : bruto <= 735_000 ? Math.round(97_862 - 0.133145 * bruto) : 0;
  return Math.max(0, imposto - reducao);
}

export type Caminho = { anexo: "III" | "V"; proLabore: number; das: number; inss: number; irrf: number; total: number; lucro: number; isento: number; paraVoce: number };

/**
 * Um mês que se repete há um ano: sem pró-labore (Anexo V) ou com o menor pró-labore que leva ao Anexo III,
 * que é 28% da receita, nunca abaixo do salário mínimo.
 */
export function planoProLabore(receita: number, ano: Ano, despesas = 0) {
  const { minimo, teto } = parametros[ano];
  const caminho = (anexo: "III" | "V"): Caminho => {
    const proLabore = anexo === "III" && receita > 0 ? Math.max(minimo, Math.ceil(receita * 0.28)) : 0;
    const das = Math.round((receita * (aliquotaEfetiva(anexo, receita * 12)?.efetiva ?? 0)) / 100);
    const inss = Math.round(Math.min(proLabore, teto) * 0.11);
    const irrf = proLabore ? irrfMensal(proLabore, inss) : 0;
    const lucro = receita - das - proLabore - despesas;
    // sem contabilidade, o lucro isento vai até 32% da receita menos o DAS (LC 123, art. 14 § 1º)
    const isento = Math.max(0, Math.min(lucro, Math.round(receita * 0.32) - das));
    return { anexo, proLabore, das, inss, irrf, total: das + inss + irrf, lucro, isento, paraVoce: proLabore - inss - irrf + Math.max(0, lucro) };
  };
  const sem = caminho("V");
  const com = caminho("III");
  return {
    sem, com,
    melhor: com.total < sem.total ? com : sem,
    // abaixo disto o INSS sobre o salário mínimo custa mais que a diferença entre 15,5% e 6%
    virada: Math.round((minimo * 0.11) / 0.095),
  };
}

/* ---------- o que muda nos próximos anos ---------- */

export const mudancas: { quando: string; titulo: string; detalhe: string; fonte: Fonte; verificado: string }[] = [
  { quando: "2026", titulo: "Multa de declaração do Simples começa no dia seguinte ao prazo", detalhe: "Vale para PGDAS-D desde 01/01/2026.", fonte: multas2026, verificado: "2026-12-24" },
  { quando: "2026", titulo: "Retenção sobre lucros altos", detalhe: "10% quando uma empresa paga à mesma pessoa mais de R$ 50 mil no mês.", fonte: lei15270, verificado: "2026-12-24" },
  { quando: "2026", titulo: "NFS-e pelo emissor nacional", detalhe: "Para ME e EPP do Simples desde 01/11/2026.", fonte: nfseNacional, verificado: "" },
  { quando: "2027", titulo: "IBS e CBS entram no Simples", detalhe: "Ficam dentro do DAS, salvo opção pelo regime regular. Março de 2027 é a próxima janela, para o segundo semestre.", fonte: reforma2027, verificado: "2026-12-24" },
  { quando: "2027", titulo: "Faturamento passa a seguir o documento fiscal", detalhe: "A apuração do Simples fica ligada à emissão da nota. Venda sem nota vira problema de apuração.", fonte: reforma2027, verificado: "2026-12-24" },
  { quando: "2027", titulo: "DEFIS deixa de ser declaração separada", detalhe: "A de 2026 ainda é entregue até 31/03/2027. Depois as informações vão dentro do PGDAS-D.", fonte: cgsn140, verificado: "" },
  { quando: "2028", titulo: "Limite do MEI sobe para R$ 140 mil", detalhe: "Muda também a referência da venda experimental do Inova Simples.", fonte: lc238, verificado: "2026-12-24" },
];

/* ---------- perguntas ao contador ---------- */

export const perguntasIniciais: { chave: string; prioridade: 1 | 2 | 3; texto: string }[] = [
  { chave: "regime", prioridade: 1, texto: "Qual é o regime tributário efetivo da YWP?" },
  { chave: "obrigacoes", prioridade: 1, texto: "Quais obrigações são realmente aplicáveis?" },
  { chave: "desde-abertura", prioridade: 1, texto: "Quais declarações deveriam ter sido entregues desde a abertura?" },
  { chave: "sem-faturamento", prioridade: 1, texto: "O CNPJ pode ser considerado sem faturamento durante 2026?" },
  { chave: "receitas-cpf", prioridade: 1, texto: "Como tratar as receitas recebidas no CPF?" },
  { chave: "passivos", prioridade: 1, texto: "Existem multas ou passivos fiscais?" },
  { chave: "consulta", prioridade: 1, texto: "Como consultar oficialmente essas pendências?" },
  { chave: "antes-do-simples", prioridade: 1, texto: "Se a empresa estava fora do Simples antes da opção (lucro presumido, por exemplo), o que preciso entregar daquele período e até quando?" },
  { chave: "inova-simples", prioridade: 1, texto: "Como o Inova Simples entra no Simples Nacional? Muda alguma obrigação?" },
  { chave: "carne-leao", prioridade: 1, texto: "Há carnê-leão a recolher sobre o que entrou no CPF? Como fica na declaração anual?" },
  { chave: "receitas-anteriores", prioridade: 1, texto: "No módulo de receitas anteriores à opção do PGDAS-D, informo receita e folha zero? Isso conflita com o meu imposto de renda?" },
  { chave: "lucro-isento", prioridade: 2, texto: "Quanto posso tirar de lucro sem imposto? Vale a pena manter contabilidade formal para isso?" },
  { chave: "prefeitura", prioridade: 2, texto: "Empresa 100% online precisa de alvará, inscrição municipal ou taxas na minha cidade?" },
  { chave: "emissao-nota", prioridade: 3, texto: "Para emitir nota, compensa o certificado e-CNPJ anual ou um serviço de emissão (como o de um gateway), olhando taxas e cancelamento?" },
  { chave: "carteira-stripe", prioridade: 1, texto: "Como declarar o que ainda cai na conta Stripe do CPF até essas assinaturas acabarem? Vale trocar a conta para o CNPJ, sabendo que as assinaturas teriam de ser recriadas?" },
  { chave: "pix-manual", prioridade: 2, texto: "Pix recebido fora dos gateways (lançamento manual) tem algum tratamento diferente para DAS, ISS e nota?" },
  { chave: "zeradas", prioridade: 2, texto: "Quais declarações podem ser entregues zeradas retroativamente?" },
  { chave: "nfse-inova", prioridade: 2, texto: "O tipo do CNPJ permite e obriga a emitir NFS-e? Qual o código do serviço?" },
  { chave: "transicao", prioridade: 2, texto: "Como fazer corretamente a transição do CPF para o CNPJ?" },
  { chave: "custo-minimo", prioridade: 2, texto: "Qual é o custo mínimo para manter o CNPJ regular?" },
  { chave: "sozinho", prioridade: 2, texto: "Quais obrigações consigo cumprir sozinho?" },
  { chave: "exige-contador", prioridade: 2, texto: "Quais exigem obrigatoriamente um contador?" },
  { chave: "por-produto", prioridade: 3, texto: "Qual é a tributação adequada para cada produto?" },
  { chave: "fator-r", prioridade: 3, texto: "Como funciona o Fator R na operação da YWP?" },
  { chave: "pro-labore", prioridade: 3, texto: "Existe obrigação de pró-labore na situação atual?" },
  { chave: "certificado", prioridade: 3, texto: "Preciso de certificado digital?" },
  { chave: "automatizar-nota", prioridade: 3, texto: "Como automatizar a emissão de notas fiscais?" },
  { chave: "reforma", prioridade: 3, texto: "O que muda para a empresa em 2027 com o IBS e a CBS?" },
];
export type Pergunta = { chave: string; prioridade: number; texto: string; resposta: string; decisao: string; respondidoPor: string; validadoEm: string };

export type CustoFiscal = { nome: string; mensal: number; tipo: "obrigatório" | "opcional" | "eventual"; base: Base; observacao: string };
export const custosPadrao: CustoFiscal[] = [
  { nome: "DAS sem faturamento", mensal: 0, tipo: "obrigatório", base: "inferencia", observacao: "Sem receita não há imposto a pagar. A declaração continua." },
  { nome: "Honorários do contador", mensal: 0, tipo: "opcional", base: "inferencia", observacao: "Preencha com o orçamento que receber." },
  { nome: "Certificado e-CNPJ A1", mensal: 1500, tipo: "opcional", base: "inferencia", observacao: "Cerca de R$ 180 por ano, para emitir nota pela API." },
  { nome: "Alvará e taxas municipais", mensal: 0, tipo: "obrigatório", base: "inferencia", observacao: "Depende do município. Consultar." },
  { nome: "INSS sobre o pró-labore", mensal: 0, tipo: "eventual", base: "inferencia", observacao: "11% do pró-labore, só se houver." },
];

export type Anexo = { id: number; alvo: string; nome: string; tipo: string; tamanho: number; criado: string };
export type Historico = { quando: string; quem: string; acao: string; alvo: string; detalhe: string };

export type CentralFiscal = {
  hoje: string;
  perfil: Perfil;
  custos: CustoFiscal[];
  meses: MesFiscal[];
  registros: Registro[];
  regras: Regra[];
  ajustes: Ajuste[];
  lancamentos: Lancamento[];
  perguntas: Pergunta[];
  anexos: Anexo[];
  historico: Historico[];
  pagamentos: Pago[];
  custosOperacionais: number;
};
