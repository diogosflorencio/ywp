// Todas as contas do painel. Entradas em centavos, sem acesso a banco.
import { sistemas } from "../src/lib/empresa";
import { dataBrasil } from "./nfse/tipos";
import type { Custo, Pagamento, Resumo } from "./tipos";

export const mesDe = (iso: string) => dataBrasil(iso).slice(0, 7);

export function ultimosMeses(agora: Date, n: number): string[] {
  const [ano, mes] = mesDe(agora.toISOString()).split("-").map(Number) as [number, number];
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(ano, mes - 1 - (n - 1 - i), 1)).toISOString().slice(0, 7));
}

export const proximoMes = (mes: string, n = 1) => {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
};

/** Quanto o custo pesa naquele mês. Anual é dividido por 12; gasto único entra só no mês dele. */
export function custoNoMes(c: Custo, mes: string): number {
  if (c.periodo === "unico") return c.inicio === mes ? c.valor : 0;
  if (mes < c.inicio || (c.fim && mes > c.fim)) return 0;
  // vale o que foi confirmado; sem confirmação, o valor cadastrado
  if (c.periodo === "mensal") return c.confirmados?.[mes] ?? c.valor;
  return Math.round((c.confirmados?.[cobrancaAnual(c, mes)] ?? c.valor) / 12);
}

/** O mês da última renovação anual até `mes`. */
export function cobrancaAnual(c: Custo, mes: string): string {
  const aniversario = `${mes.slice(0, 4)}-${c.inicio.slice(5)}`;
  return aniversario <= mes ? aniversario : `${Number(mes.slice(0, 4)) - 1}-${c.inicio.slice(5)}`;
}

/** Cobranças que já deveriam ter acontecido e ainda não foram confirmadas. A primeira conta como feita. */
export function aConfirmar(custos: Custo[], mes: string) {
  return custos.flatMap((c) => {
    if (c.periodo === "unico") return [];
    const cobranca = c.periodo === "mensal" ? mes : cobrancaAnual(c, mes);
    if (cobranca <= c.inicio || (c.fim && cobranca > c.fim) || c.confirmados?.[cobranca] !== undefined) return [];
    return [{ custo: c, mes: cobranca }];
  });
}

const soma = (lista: number[]) => lista.reduce((a, b) => a + b, 0);
const somarPor = <T,>(lista: T[], chave: (t: T) => string, valor: (t: T) => number) => {
  const m: Record<string, number> = {};
  for (const item of lista) m[chave(item)] = (m[chave(item)] ?? 0) + valor(item);
  return m;
};

export type Entradas = {
  pagamentos: Pagamento[];
  custos: Custo[];
  resumos: Resumo[];
  config: Record<string, string | undefined>;
  agora: Date;
};

export type Recorte = { sistema: string; gateway: string; metodo: string; bruto: number; devolvido: number; tarifa: number; semTarifa: number; liquido: number };

/** Por produto, gateway e forma. Tarifa desconhecida é contada à parte, nunca como zero informado. */
export function recortes(lista: Pagamento[]): Recorte[] {
  const grupos = new Map<string, Recorte>();
  for (const p of lista) {
    const chave = `${p.sistema}|${p.gateway}|${p.metodo}`;
    const r = grupos.get(chave) ?? { sistema: p.sistema, gateway: p.gateway, metodo: p.metodo, bruto: 0, devolvido: 0, tarifa: 0, semTarifa: 0, liquido: 0 };
    r.bruto += p.valor;
    r.devolvido += p.estornado;
    r.tarifa += p.taxa ?? 0;
    if (p.taxa === null) r.semTarifa += 1;
    r.liquido += p.valor - p.estornado - (p.taxa ?? 0);
    grupos.set(chave, r);
  }
  return [...grupos.values()];
}

export function calcular({ pagamentos, custos, resumos, config, agora }: Entradas) {
  const validos = pagamentos.filter((p) => !p.teste);
  const liquido = (p: Pagamento) => p.valor - p.estornado;
  const meses = ultimosMeses(agora, 12);
  const aliquota = Number(config.aliquota_imposto ?? 6);
  const limiteAnual = Number(config.limite_anual ?? 8_100_000);

  const resumirMes = (mes: string) => {
    const doMes = validos.filter((p) => mesDe(p.data) === mes);
    const receita = soma(doMes.map(liquido));
    const taxas = soma(doMes.map((p) => p.taxa ?? 0));
    const imposto = Math.round((receita * aliquota) / 100);
    const gastos = soma(custos.map((c) => custoNoMes(c, mes)));
    return {
      mes,
      receita,
      taxas,
      imposto,
      custos: gastos,
      sobra: receita - taxas - imposto - gastos,
      pagamentos: doMes.filter((p) => liquido(p) > 0).length,
      porSistema: somarPor(doMes, (p) => p.sistema, liquido),
      porMetodo: somarPor(doMes, (p) => p.metodo, liquido),
      recortes: recortes(doMes),
    };
  };
  const porMes = meses.map(resumirMes);
  // todos os meses desde o primeiro pagamento, para consultar anos anteriores
  const primeiro = validos.map((p) => mesDe(p.data)).sort()[0];
  const historico = [...porMes];
  while (primeiro && historico[0]!.mes > primeiro) historico.unshift(resumirMes(proximoMes(historico[0]!.mes, -1)));

  const assinaturas = resumos.map((r) => r.assinaturas);
  const total = (f: (a: Resumo["assinaturas"]) => number) => soma(assinaturas.map(f));
  // a AbacatePay vem à parte da Stripe, então somar não conta a mesma assinatura duas vezes
  const abacate = (r?: Resumo) => r?.recebimentos?.abacate?.recurring ?? { subscribers: 0, monthlyCents: 0 };
  const mrr = total((a) => a.mrrCentavos) + soma(resumos.map((r) => abacate(r).monthlyCents));
  const ativas = total((a) => a.ativas) + soma(resumos.map((r) => abacate(r).subscribers));
  const canceladas30d = total((a) => a.canceladas30d);
  const ticket = ativas ? Math.round(mrr / ativas) : 0;
  // cancelaram nos últimos 30 dias, sobre quem estava na base
  const churn = ativas + canceladas30d ? canceladas30d / (ativas + canceladas30d) : 0;
  const usuarios = soma(resumos.map((r) => r.usuarios.total));

  const fluxo = meses.map((mes) => ({
    mes,
    novas: total((a) => a.porMes.find((x) => x.mes === mes)?.novas ?? 0),
    canceladas: total((a) => a.porMes.find((x) => x.mes === mes)?.canceladas ?? 0),
  }));

  // previsão: saldo médio de assinaturas dos três últimos meses fechados, ao ticket médio atual
  const fechados = fluxo.slice(-4, -1);
  const saldoMensal = fechados.length ? soma(fechados.map((f) => f.novas - f.canceladas)) / fechados.length : 0;
  const mesAtual = meses[meses.length - 1]!;
  const previsao = Array.from({ length: 12 }, (_, i) => {
    const assinantes = Math.max(0, Math.round(ativas + saldoMensal * (i + 1)));
    const receita = assinantes * ticket;
    const imposto = Math.round((receita * aliquota) / 100);
    const mes = proximoMes(mesAtual, i + 1);
    const gastos = soma(custos.filter((c) => c.periodo !== "unico").map((c) => custoNoMes(c, mes)));
    return { mes, assinantes, receita, imposto, custos: gastos, sobra: receita - imposto - gastos };
  });

  const em12 = validos.filter((p) => meses.includes(mesDe(p.data)));
  const noAno = soma(validos.filter((p) => mesDe(p.data).startsWith(mesAtual.slice(0, 4))).map(liquido));
  const atual = porMes[porMes.length - 1]!;
  const anterior = porMes[porMes.length - 2]!;

  return {
    meses,
    porMes,
    historico,
    mes: {
      ...atual,
      crescimento: anterior.receita ? (atual.receita - anterior.receita) / anterior.receita : null,
    },
    assinaturas: {
      mrr,
      ativas,
      mensais: total((a) => a.mensais),
      anuais: total((a) => a.anuais),
      atrasadas: total((a) => a.atrasadas),
      cancelamentoAgendado: total((a) => a.cancelamentoAgendado),
      novas30d: total((a) => a.novas30d),
      canceladas30d,
      ticket,
      churn,
      valorPorCliente: churn > 0 ? Math.round(ticket / churn) : null,
      usuarios,
      novosUsuarios30d: soma(resumos.map((r) => r.usuarios.novos30d)),
      conversao: usuarios ? ativas / usuarios : 0,
    },
    fluxo,
    previsao,
    recebimentos: resumos.flatMap((r) => (r.recebimentos ? [{ sistema: r.sistema, ...r.recebimentos }] : [])),
    metodos: somarPor(em12, (p) => p.metodo, liquido),
    impostos: {
      aliquota,
      limiteAnual,
      noAno,
      usoDoLimite: limiteAnual ? noAno / limiteAnual : 0,
      ultimos12: soma(porMes.map((m) => m.receita)),
      doMes: atual.imposto,
    },
    custos: {
      mensal: atual.custos,
      porCategoria: somarPor(custos, (c) => c.categoria, (c) => custoNoMes(c, mesAtual)),
    },
    sistemas: sistemas.map((s) => {
      const r = resumos.find((x) => x.sistema === s.slug);
      return {
        slug: s.slug,
        nome: s.nome,
        categoria: s.categoria,
        conectado: Boolean(r),
        receitaMes: atual.porSistema[s.slug] ?? 0,
        receita12m: soma(porMes.map((m) => m.porSistema[s.slug] ?? 0)),
        mrr: (r?.assinaturas.mrrCentavos ?? 0) + abacate(r).monthlyCents,
        assinantes: (r?.assinaturas.ativas ?? 0) + abacate(r).subscribers,
        usuarios: r?.usuarios.total ?? 0,
        novosUsuarios30d: r?.usuarios.novos30d ?? 0,
        canceladas30d: r?.assinaturas.canceladas30d ?? 0,
      };
    }),
  };
}

export type Painel = ReturnType<typeof calcular>;
