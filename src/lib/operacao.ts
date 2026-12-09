// Dados de EXEMPLO das operações. Todas as telas leem daqui, então os totais
// sempre batem. Quando o D1 for ligado, só este arquivo muda.
export const meses = ["Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export const produtos = [
  { nome: "Catallogo", cor: "#b49cff", receita: [800, 1200, 1700, 2200, 2700, 3200], assinantes: 41, uptime: 99.95 },
  { nome: "Agenndo", cor: "#5fc9ff", receita: [400, 700, 900, 1200, 1600, 2000], assinantes: 23, uptime: 99.98 },
  { nome: "Obrando", cor: "#ffb454", receita: [0, 0, 180, 270, 360, 450], assinantes: 5, uptime: 99.9 },
  { nome: "Pagga", cor: "#ff7a8a", receita: [0, 0, 0, 120, 200, 280], assinantes: 4, uptime: 99.87 },
  { nome: "Turmma", cor: "#6fe3b2", receita: [0, 0, 0, 0, 90, 150], assinantes: 3, uptime: 99.92 },
  { nome: "Estoquee", cor: "#f59ad0", receita: [0, 0, 0, 0, 60, 120], assinantes: 2, uptime: 99.9 },
  { nome: "Clinnica", cor: "#e6e08a", receita: [0, 0, 0, 0, 0, 90], assinantes: 1, uptime: 99.96 },
  { nome: "Eventtos", cor: "#a8b0c0", receita: [0, 0, 0, 0, 0, 60], assinantes: 1, uptime: 99.82 },
];

export const custos = [
  { item: "Servidores e banco de dados", categoria: "Infraestrutura", recorrencia: "Mensal", valor: 420 },
  { item: "Armazenamento de arquivos", categoria: "Infraestrutura", recorrencia: "Mensal", valor: 110 },
  { item: "Domínios", categoria: "Domínios", recorrencia: "Anual", valor: 480 },
  { item: "E-mail transacional", categoria: "Ferramentas", recorrencia: "Mensal", valor: 130 },
  { item: "Ferramentas de desenvolvimento", categoria: "Ferramentas", recorrencia: "Mensal", valor: 350 },
  { item: "Contabilidade", categoria: "Serviços", recorrencia: "Mensal", valor: 250 },
  { item: "Anúncios", categoria: "Marketing", recorrencia: "Mensal", valor: 300 },
];

export const mensal = (c: { recorrencia: string; valor: number }) => (c.recorrencia === "Anual" ? c.valor / 12 : c.valor);

export const receitaTotal = meses.map((_, i) => produtos.reduce((a, p) => a + p.receita[i], 0));
export const custoMensal = custos.reduce((a, c) => a + mensal(c), 0);
// Histórico de custos para o comparativo (proporção do custo atual).
export const custoHistorico = [0.7, 0.76, 0.82, 0.9, 0.95, 1].map((f) => Math.round(custoMensal * f));
export const assinantes = produtos.reduce((a, p) => a + p.assinantes, 0);

const cores = ["#b49cff", "#ffb454", "#5fc9ff", "#ff7a8a", "#6fe3b2"];
export const custosPorCategoria = Object.entries(
  custos.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.categoria]: (acc[c.categoria] ?? 0) + mensal(c) }), {})
)
  .sort((a, b) => b[1] - a[1])
  .map(([nome, valor], i) => ({ nome, valor, cor: cores[i] ?? "var(--text-muted)" }));
