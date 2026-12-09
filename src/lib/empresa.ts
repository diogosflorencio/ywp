// Dados institucionais da YWP. Preencher o que estiver como "a definir"
// quando a empresa estiver aberta. O nome da marca é sempre YourWebPlace, junto.
export const empresa = {
  nome: "YWP",
  nomeCompleto: "YourWebPlace",
  dominio: "yourwebplace.com.br",
  url: "https://yourwebplace.com.br",
  email: "ywp@yourwebplace.com.br",
  suporte: "suporte@yourwebplace.com.br",
  cnpj: "a definir",
  endereco: "a definir",
  descricao:
    "A YWP é uma empresa de tecnologia que cria e opera sistemas online. Cuidamos de produto, infraestrutura e suporte, do primeiro commit ao milésimo usuário.",
};

export type Status = "no-ar" | "desenvolvimento";

export type Sistema = {
  slug: string;
  nome: string;
  categoria: string;
  resumo: string;
  descricao: string;
  status: Status;
  /** Site público, quando existir. */
  site?: string;
  /** Números verificáveis no código dos produtos. */
  numeros: { valor: string; rotulo: string }[];
  recursos: { titulo: string; texto: string }[];
  /** Prints reais (arquivos em /public/prints). */
  prints: { src: string; legenda: string; w: number; h: number }[];
  stack: string[];
};

// Catallogo e Agenndo são produtos reais. Os demais são sistemas planejados,
// listados como "Em desenvolvimento" para mostrar a direção da empresa.
export const sistemas: Sistema[] = [
  {
    slug: "agenndo",
    nome: "Agenndo",
    categoria: "Agendamento online",
    resumo: "Agenda online com link e QR Code. O cliente marca sozinho e o dono acompanha tudo no painel.",
    descricao:
      "Plataforma de agendamento para quem trabalha com hora marcada: salões, clínicas, estética, barbearias e perfis parecidos. Cada negócio recebe uma página pública própria, onde o cliente escolhe serviço, profissional, data e horário. O dono e a equipe controlam agenda, serviços, clientes e finanças em um painel.",
    status: "no-ar",
    site: "https://www.agenndo.com.br",
    numeros: [
      { valor: "8", rotulo: "segmentos com página própria" },
      { valor: "24h", rotulo: "cliente agenda a qualquer hora" },
      { valor: "3", rotulo: "formas de cobrança: Mercado Pago, Pix e assinatura" },
      { valor: "Free", rotulo: "plano gratuito, sem cartão" },
    ],
    recursos: [
      { titulo: "Página pública do negócio", texto: "Endereço próprio, cores e fotos da marca, pronta para bio do Instagram, WhatsApp e QR Code." },
      { titulo: "Agenda e equipe", texto: "Disponibilidade por profissional, serviços com preço e duração, e comissões para colaboradores." },
      { titulo: "Pagamento do atendimento", texto: "Sinal ou valor total via Mercado Pago do próprio negócio, ou Pix manual na confirmação." },
      { titulo: "Painel financeiro", texto: "Receita, presença e histórico de clientes atualizados a cada reserva." },
    ],
    prints: [
      { src: "/prints/agenndo-1.webp", legenda: "Página inicial e painel no celular", w: 1600, h: 925 },
      { src: "/prints/agenndo-2.webp", legenda: "Como funciona, em três passos", w: 1600, h: 481 },
      { src: "/prints/agenndo-3.webp", legenda: "Páginas de negócio, cada uma com a cara da marca", w: 1600, h: 829 },
    ],
    stack: ["Next.js", "Supabase", "Stripe", "Mercado Pago"],
  },
  {
    slug: "catallogo",
    nome: "Catallogo",
    categoria: "Catálogo e vendas",
    resumo: "Catálogo online que vira vitrine: pedido pelo WhatsApp ou checkout com Mercado Pago, sem taxa por venda.",
    descricao:
      "Plataforma para criar e compartilhar catálogos de produtos. O vendedor monta a loja em minutos, escolhe um modelo visual e divulga por link ou QR Code. O cliente monta o pedido sozinho e finaliza pelo WhatsApp, com mensagem pronta, ou pelo checkout online. A cobrança é só a assinatura, sem comissão sobre as vendas.",
    status: "no-ar",
    site: "https://catallogo.com.br",
    numeros: [
      { valor: "9", rotulo: "modelos visuais de loja" },
      { valor: "0%", rotulo: "taxa por venda, apenas assinatura" },
      { valor: "2", rotulo: "formas de fechar: WhatsApp e checkout online" },
      { valor: "Free", rotulo: "plano gratuito disponível" },
    ],
    recursos: [
      { titulo: "Modelos de loja", texto: "Loja, moda, kids, flores, restaurante, grade e outros, cada um com layout e carrinho próprios." },
      { titulo: "Pedido pelo WhatsApp", texto: "Mensagem automática com itens e dados do cliente, pronta para enviar ao vendedor." },
      { titulo: "Checkout online", texto: "Pagamento com Mercado Pago na conta do próprio vendedor." },
      { titulo: "Marketplace e feed", texto: "Lojas aparecem em uma vitrine pública, com busca por produtos, lojas e categorias." },
    ],
    prints: [
      { src: "/prints/catallogo-1.webp", legenda: "Página inicial", w: 1600, h: 814 },
      { src: "/prints/catallogo-2.webp", legenda: "Exemplo de catálogo com produtos", w: 1600, h: 851 },
      { src: "/prints/catallogo-3.webp", legenda: "Do pedido desorganizado ao catálogo organizado", w: 1600, h: 703 },
    ],
    stack: ["Next.js", "Supabase", "Firebase Auth", "Stripe", "Cloudflare"],
  },
  {
    slug: "obrando",
    nome: "Obrando",
    categoria: "Gestão de obras",
    resumo: "Diário de obra, relatórios diários e controle de equipes e materiais em campo.",
    descricao:
      "Sistema para empresas de construção e manutenção registrarem o dia a dia da obra: efetivo, serviços executados, materiais, fotos e ocorrências, com relatório diário pronto para o cliente.",
    status: "no-ar",
    numeros: [],
    recursos: [
      { titulo: "Relatório diário de obra", texto: "Registro de efetivo, atividades e ocorrências, com fotos." },
      { titulo: "Equipes e materiais", texto: "Controle de quem está em cada frente e do que foi consumido." },
      { titulo: "Funciona no celular", texto: "Preenchimento em campo, mesmo com internet fraca." },
    ],
    prints: [],
    stack: ["Next.js", "Cloudflare"],
  },
  {
    slug: "pagga",
    nome: "Pagga",
    categoria: "Cobranças e financeiro",
    resumo: "Cobranças recorrentes, links de pagamento e controle de recebimentos para quem presta serviço.",
    descricao:
      "Sistema para emitir cobranças, acompanhar quem pagou e organizar o fluxo de caixa de pequenas e médias operações, com lembretes automáticos.",
    status: "no-ar",
    numeros: [],
    recursos: [
      { titulo: "Cobranças recorrentes", texto: "Mensalidades e parcelas com lembrete antes do vencimento." },
      { titulo: "Links de pagamento", texto: "Cobrança por link, Pix ou cartão." },
      { titulo: "Fluxo de caixa", texto: "Entradas, saídas e previsão em uma tela." },
    ],
    prints: [],
    stack: ["Next.js", "Cloudflare"],
  },
  {
    slug: "turmma",
    nome: "Turmma",
    categoria: "Cursos e turmas",
    resumo: "Gestão de turmas, alunos, presença e mensalidades para escolas e professores.",
    descricao:
      "Sistema para quem dá aula: cadastro de alunos, turmas e horários, chamada, material e cobrança das mensalidades em um só lugar.",
    status: "no-ar",
    numeros: [],
    recursos: [
      { titulo: "Turmas e alunos", texto: "Cadastro, horários e histórico de cada aluno." },
      { titulo: "Chamada e presença", texto: "Registro rápido, direto do celular." },
      { titulo: "Mensalidades", texto: "Cobrança e controle de inadimplência." },
    ],
    prints: [],
    stack: ["Next.js", "Cloudflare"],
  },
  {
    slug: "estoquee",
    nome: "Estoquee",
    categoria: "Controle de estoque",
    resumo: "Entradas, saídas e inventário de produtos, com alerta de estoque mínimo.",
    descricao:
      "Sistema de controle de estoque para lojas e pequenas indústrias: cadastro de produtos, movimentações, inventário por contagem e alertas quando um item chega no mínimo.",
    status: "no-ar",
    numeros: [],
    recursos: [
      { titulo: "Movimentações", texto: "Entradas, saídas e ajustes, com histórico por produto." },
      { titulo: "Estoque mínimo", texto: "Alerta automático antes de faltar mercadoria." },
      { titulo: "Inventário", texto: "Contagem pelo celular e conferência com o saldo do sistema." },
    ],
    prints: [],
    stack: ["Next.js", "Cloudflare"],
  },
  {
    slug: "clinnica",
    nome: "Clinnica",
    categoria: "Gestão de clínicas",
    resumo: "Prontuário, agenda de consultas e financeiro para consultórios e clínicas.",
    descricao:
      "Sistema para consultórios e clínicas organizarem pacientes, consultas e recebimentos: prontuário simples, histórico de atendimentos e controle financeiro por profissional.",
    status: "no-ar",
    numeros: [],
    recursos: [
      { titulo: "Pacientes e prontuário", texto: "Cadastro, histórico de atendimentos e anotações por consulta." },
      { titulo: "Agenda por profissional", texto: "Horários, encaixes e confirmação pelo WhatsApp." },
      { titulo: "Financeiro", texto: "Recebimentos e repasses por profissional." },
    ],
    prints: [],
    stack: ["Next.js", "Cloudflare"],
  },
  {
    slug: "eventtos",
    nome: "Eventtos",
    categoria: "Eventos e ingressos",
    resumo: "Página do evento, venda de ingressos e controle de entrada por QR Code.",
    descricao:
      "Sistema para organizar eventos pequenos e médios: página de divulgação, venda de ingressos, lista de convidados e conferência na entrada por QR Code.",
    status: "no-ar",
    numeros: [],
    recursos: [
      { titulo: "Página do evento", texto: "Divulgação com data, local e lotes de ingresso." },
      { titulo: "Venda de ingressos", texto: "Pagamento por Pix ou cartão, com ingresso digital." },
      { titulo: "Controle de entrada", texto: "Leitura de QR Code e lista de presença em tempo real." },
    ],
    prints: [],
    stack: ["Next.js", "Cloudflare"],
  },
];

export const statusLabel: Record<Status, string> = {
  "no-ar": "No ar",
  desenvolvimento: "Em desenvolvimento",
};

export const areas = [
  { nome: "Engenharia", texto: "Equipe de 5 engenheiros: desenvolvimento dos produtos, infraestrutura e segurança." },
  { nome: "Produto e design", texto: "Pesquisa com usuários, interface e evolução de cada sistema." },
  { nome: "Financeiro", texto: "Custos, faturamento, impostos e saúde financeira de cada produto." },
  { nome: "Teleatendimento", texto: "Primeiro contato com quem usa os sistemas, por telefone e mensagem." },
  { nome: "Suporte", texto: "Atendimento técnico, por pessoas que conhecem o código." },
  { nome: "Marketing e comunicação", texto: "Site, conteúdo e relacionamento com os usuários." },
];
