// Formato do funil e as contas feitas em cima dele, no painel e no servidor.
export type LinhaFunil = { sistema: string; dia: string; etapa: string; origem: string; motivo: string; quantidade: number };
export type Etapa = { chave: string; nome: string };
export type Funil = { linhas: LinhaFunil[]; etapas: Record<string, Etapa[]>; erros: Record<string, string> };
export type Alerta = { sistema: string; cliques: number; entradas: number };

export const origens: Record<string, string> = {
  google: "Google",
  anuncio_google: "Anúncio no Google",
  anuncio_meta: "Anúncio no Instagram ou Facebook",
  instagram: "Instagram",
  direto: "Direto",
  outros: "Outros",
  sem_origem: "Sem registro",
};

export const nomeDaOrigem = (o: string) => origens[o] ?? o;

/** Etapas que não entram no desenho do funil: voltar a entrar, falhar e ser cliente não são um passo de quem assina. */
export const FORA_DO_FUNIL = ["entrou", "falha", "acesso", "acesso_cliente", "conta_cliente"];

export const MINIMO_CLIQUES = 10;
export const MINIMO_ENTRADAS = 0.3;

export const diaAntes = (dia: string, n: number) => {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};

/**
 * Contas e assinaturas vêm do banco de cada sistema, desde sempre. Visitas só a partir do dia em que
 * o contador entrou no ar. Para as porcentagens, separa o que é de antes disso.
 */
export function separarPelaContagem(linhas: LinhaFunil[], todasDoSistema: LinhaFunil[]) {
  const inicio = todasDoSistema.filter((l) => l.etapa === "visita").map((l) => l.dia).sort()[0];
  return {
    inicio,
    comparaveis: inicio ? linhas.filter((l) => l.dia >= inicio) : linhas,
    antes: inicio ? linhas.filter((l) => l.dia < inicio) : [],
  };
}

const ENTRADAS = [
  ["conta", "Criaram conta"],
  ["acesso", "Já tinham conta"],
  ["acesso_cliente", "Clientes que já tinham conta"],
] as const;

/**
 * O que aconteceu com quem clicou em entrar: clique = entrou + não entrou. As partes de "entrou" nunca
 * passam dele, e o que não tem detalhe fica à parte. Só conta a partir do primeiro dia com clique.
 */
export function depoisDoClique(linhas: LinhaFunil[], todasDoSistema: LinhaFunil[]) {
  const inicio = todasDoSistema.filter((l) => l.etapa === "clique").map((l) => l.dia).sort()[0];
  if (!inicio) return null;
  const soma = (etapa: string) => linhas.filter((l) => l.dia >= inicio && l.etapa === etapa).reduce((a, l) => a + l.quantidade, 0);
  const cliques = soma("clique");
  const entrou = Math.min(cliques, soma("entrou"));
  let resto = entrou;
  const partes: { nome: string; total: number }[] = ENTRADAS.map(([etapa, nome]) => {
    const total = Math.min(resto, soma(etapa));
    resto -= total;
    return { nome, total };
  });
  partes.push({ nome: "Entraram, sem detalhe", total: resto });
  return { inicio, cliques, entrou, naoEntrou: cliques - entrou, partes: partes.filter((p) => p.total > 0) };
}

/** Muita gente clicando em entrar e quase ninguém entrando, hoje e ontem, é erro no login. */
export function alertas(linhas: LinhaFunil[], hoje: string): Alerta[] {
  const desde = diaAntes(hoje, 1);
  const recentes = linhas.filter((l) => l.dia >= desde);
  return [...new Set(recentes.map((l) => l.sistema))].flatMap((sistema) => {
    const soma = (etapa: string) => recentes.filter((l) => l.sistema === sistema && l.etapa === etapa).reduce((a, l) => a + l.quantidade, 0);
    const cliques = soma("clique");
    const entradas = soma("entrou");
    return cliques >= MINIMO_CLIQUES && entradas < cliques * MINIMO_ENTRADAS ? [{ sistema, cliques, entradas }] : [];
  });
}
