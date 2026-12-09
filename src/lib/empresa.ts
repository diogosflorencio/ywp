// Dados institucionais da YWP. Preencher o que estiver como "a definir"
// quando a empresa estiver aberta.
export const empresa = {
  nome: "YWP",
  nomeCompleto: "Your Webplace",
  dominio: "yourwebplace.com.br",
  url: "https://yourwebplace.com.br",
  email: "ywp@yourwebplace.com.br",
  suporte: "suporte@yourwebplace.com.br",
  cnpj: "a definir",
  endereco: "a definir",
  descricao:
    "A YWP é uma empresa de tecnologia que cria e opera sistemas SaaS. Cuidamos de produto, infraestrutura e suporte, do primeiro commit ao milésimo usuário.",
};

export type Sistema = {
  slug: string;
  nome: string;
  resumo: string;
  url: string;
  status: "operacional" | "em-breve";
};

export const sistemas: Sistema[] = [
  {
    slug: "catallogo",
    nome: "Catallogo",
    resumo: "Catálogo online para o negócio mostrar produtos e receber pedidos sem depender de planilha.",
    url: "#",
    status: "operacional",
  },
  {
    slug: "agenndo",
    nome: "Agenndo",
    resumo: "Agenda online com horários, clientes e confirmação, feita para quem vive de atendimento.",
    url: "#",
    status: "operacional",
  },
];
