// Dados da empresa que só aparecem no painel e podem ser editados lá.
export const fichaPadrao: Record<string, string> = {
  descricao: "A YWP é uma empresa de tecnologia que cria e opera sistemas online. Cuidamos de produto, infraestrutura e suporte, do primeiro commit ao milésimo usuário.",
  fundador: "Diogo Florencio",
  atividade: "Desenvolvimento e operação de software",
  dominio: "yourwebplace.com.br",
  hospedagem: "Cloudflare (Pages e Workers)",
  banco: "Cloudflare D1 e Supabase",
  arquivos: "Cloudflare R2",
  login: "Firebase",
  pagamentos: "Stripe e Mercado Pago",
  codigo: "GitHub, com publicação automática",
  titulos: "Unbounded",
  texto: "Sora",
  assinatura: "Equipe <produto> - YWP",
};

export function limparFicha(bruto: unknown): Record<string, string> {
  const b = (bruto ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(fichaPadrao).map(([k, padrao]) => {
      const v = b[k];
      return [k, typeof v === "string" && v.trim() ? v.trim().slice(0, 400) : padrao];
    }),
  );
}
