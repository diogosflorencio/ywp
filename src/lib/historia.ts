// Quem somos: setores, trajetória, valores e o que a empresa faz.
// "pessoas" é o número que aparece no site: ajuste aqui.

export type Setor = { nome: string; pessoas: number; cor: string; texto: string; faz: string[]; apelido: string };

// Do topo do prédio para o térreo.
export const setores: Setor[] = [
  { nome: "Diretoria e estratégia", pessoas: 1, cor: "#ffb454", apelido: "A cobertura", texto: "Decide o que vira produto, o que espera e para onde a empresa vai.", faz: ["Prioridades do ano", "Metas por produto", "Parcerias"] },
  { nome: "Produto e design", pessoas: 3, cor: "#c9b6ff", apelido: "O ateliê", texto: "Escuta o problema, escreve o briefing e transforma tudo em telas que a pessoa entende sem manual.", faz: ["Briefing", "Protótipo e interface", "Teste com usuários"] },
  { nome: "Engenharia", pessoas: 5, cor: "#7fb5ff", apelido: "A oficina", texto: "Engenheiros de software que programam, revisam, publicam e atualizam os sistemas.", faz: ["Web e celular", "APIs e integrações", "Correções e versões novas"] },
  { nome: "Infraestrutura e dados", pessoas: 2, cor: "#5fe0c4", apelido: "A casa de máquinas", texto: "Cuida de servidores, bancos de dados, backups e segurança.", faz: ["Cloudflare", "Bancos de dados", "Monitoramento"] },
  { nome: "Vendas", pessoas: 4, cor: "#ffd166", apelido: "O balcão", texto: "Mostra os produtos, entende o negócio de quem chega e indica o plano certo.", faz: ["Demonstrações", "Propostas", "Implantação"] },
  { nome: "Marketing e comunicação", pessoas: 2, cor: "#ff9f68", apelido: "A rádio", texto: "Conta o que a empresa faz, sem promessa que o produto não cumpre.", faz: ["Conteúdo e blog", "Redes sociais", "Campanhas"] },
  { nome: "Financeiro e gestão", pessoas: 2, cor: "#8fe08a", apelido: "O cofre", texto: "Acompanha custos, cobranças, notas e impostos de cada produto.", faz: ["Faturamento", "Custos", "Contabilidade"] },
  { nome: "Suporte financeiro", pessoas: 2, cor: "#f59ad0", apelido: "O guichê", texto: "Tira dúvidas sobre cobrança, plano, nota e pagamento.", faz: ["Cobranças", "Planos e assinaturas", "Notas fiscais"] },
  { nome: "Suporte técnico", pessoas: 3, cor: "#9ad7ff", apelido: "O térreo, porta aberta", texto: "Resolve o problema de quem usa, por telefone, WhatsApp ou e-mail.", faz: ["Chamados", "Passo a passo", "Retorno até resolver"] },
];

export const totalPessoas = setores.reduce((a, s) => a + s.pessoas, 0);

export const trajetoria = [
  { ano: "2015", titulo: "A primeira ideia", texto: "Surge a vontade de criar sistemas para pequenos negócios, daqueles que ainda resolvem tudo no caderno e na calculadora." },
  { ano: "2016 a 2020", titulo: "Do outro lado do balcão", texto: "Anos de atendimento ao cliente, vendo de perto onde a rotina trava. Nas horas livres, os primeiros testes com código." },
  { ano: "2021 a 2022", titulo: "Curso atrás de curso", texto: "Dedicação pesada ao estudo: cursos, especializações e projetos próprios para praticar." },
  { ano: "2023", titulo: "Faculdade", texto: "Começa Análise e Desenvolvimento de Sistemas e passa pelo Oracle Next Education. Depois vêm Engenharia da Computação e a pós em Engenharia de Software." },
  { ano: "2024", titulo: "Ferramentas em uso real", texto: "Em uma empresa de engenharia, cria automações que substituem planilhas e passam a fazer parte da rotina de vários setores." },
  { ano: "2025", titulo: "Nasce o Catallogo", texto: "O primeiro produto próprio: uma loja online que o vendedor monta sozinho e recebe pedidos pelo WhatsApp." },
  { ano: "2026", titulo: "Agenndo e YourWebPlace", texto: "Chega o Agenndo, de agendamento online, e os produtos passam a dividir a mesma base sob o nome YourWebPlace." },
];

export const valores = [
  { titulo: "Simples de usar", texto: "Se precisa de treinamento para o básico, a tela ainda não está pronta." },
  { titulo: "Preço honesto", texto: "Plano claro e sem comissão escondida sobre o que o cliente vende." },
  { titulo: "Melhorar sempre", texto: "Produto publicado é começo de conversa, não fim de projeto." },
];

export const fazemos = [
  { titulo: "Descobrir", texto: "Entendemos o negócio, a rotina e onde o tempo está sendo perdido. Sai daqui um briefing que qualquer pessoa lê.", entrega: "o problema escrito, o escopo e a ordem do que fazer primeiro.", itens: ["Briefing", "Mapa do processo", "Protótipo"] },
  { titulo: "Desenhar", texto: "Telas pensadas primeiro para o celular, com a cara de cada marca.", entrega: "as telas navegáveis para aprovar antes de programar.", itens: ["Interface", "Identidade", "Teste de uso"] },
  { titulo: "Programar", texto: "Sites, sistemas web, aplicativos e as integrações entre eles.", entrega: "versões que dá para usar e comentar, até a final.", itens: ["Web", "Android", "APIs"] },
  { titulo: "Guardar os dados", texto: "Modelagem de banco de dados, backups e acesso controlado.", entrega: "cópias de segurança e acesso separado por pessoa.", itens: ["Bancos de dados", "Backups", "LGPD"] },
  { titulo: "Colocar e manter no ar", texto: "Infraestrutura, domínio, e-mail, monitoramento e atualizações.", entrega: "endereço próprio, cadeado de segurança e avisos de falha.", itens: ["Servidores", "Publicação", "Monitoramento"] },
  { titulo: "Vender", texto: "Páginas que explicam o produto, pagamento online e assinaturas.", entrega: "a página de venda e a cobrança já funcionando.", itens: ["Landing pages", "Pagamentos", "Assinaturas"] },
  { titulo: "Organizar a gestão", texto: "Agenda, estoque, financeiro, equipes e relatórios no mesmo lugar.", entrega: "painéis com o que entrou, saiu e está pendente.", itens: ["Financeiro", "Estoque", "Relatórios"] },
  { titulo: "Automatizar", texto: "Aquela tarefa repetida todo dia vira um botão.", entrega: "a tarefa rodando sozinha, com registro do que foi feito.", itens: ["Planilhas", "Scripts", "Documentos"] },
  { titulo: "Atender", texto: "Suporte técnico e financeiro, com acompanhamento até resolver.", entrega: "um canal para chamar e o retorno até resolver.", itens: ["Telefone", "WhatsApp", "E-mail", "Canais próprios"] },
];
