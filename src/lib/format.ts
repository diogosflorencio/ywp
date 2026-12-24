export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Os dados do painel vêm em centavos. */
export const reais = (centavos: number) => brl(centavos / 100);

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
export const mesCurto = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]}/${mes.slice(2, 4)}`;

export const pct = (v: number, casas = 0) =>
  `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: casas })}%`;

export const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
export const diaHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

export const gateways: Record<string, string> = { stripe: "Stripe", abacatepay: "AbacatePay", manual: "Manual", "": "Não informado" };
export const metodos: Record<string, string> = { cartao: "Cartão", pix: "Pix", manual: "Lançamento manual", outro: "Outro" };
