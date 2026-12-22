// O que a página pública mostra e pode ser trocado pelo painel.
// Os valores daqui são o ponto de partida; o que for salvo no painel vale por cima.
import { empresa, sistemas } from "./empresa";
import { setores, trajetoria, valores } from "./historia";

export type Numero = { valor: number; sufixo: string; titulo: string; descricao: string };
export type Rede = "instagram" | "facebook" | "youtube" | "linkedin" | "tiktok" | "github";
export const REDES: Record<Rede, string> = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", linkedin: "LinkedIn", tiktok: "TikTok", github: "GitHub" };

export type Site = {
  numeros: Numero[];
  /** Pessoas por setor, pelo nome do setor. */
  pessoas: Record<string, number>;
  redes: Partial<Record<Rede, string>>;
  /** Textos trocados no painel; o que não estiver aqui usa o original. */
  textos: Record<string, string>;
};

export const totalDePessoas = (p: Record<string, number>) => Object.values(p).reduce((a, b) => a + b, 0);

const pessoas = Object.fromEntries(setores.map((s) => [s.nome, s.pessoas]));

/** Nos textos, {pessoas} e {setores} viram os totais atuais. */
export const padrao: Site = {
  numeros: [
    { valor: sistemas.length, sufixo: "", titulo: "sistemas próprios", descricao: "do catálogo online ao controle de obra" },
    { valor: totalDePessoas(pessoas), sufixo: "", titulo: "pessoas na equipe", descricao: "divididas em {setores} setores" },
    { valor: 2026 - 2015, sufixo: "", titulo: "anos desde a primeira ideia", descricao: "que surgiu em 2015" },
    { valor: 9, sufixo: "", titulo: "modelos de loja", descricao: "prontos no Catallogo" },
    { valor: 8, sufixo: "", titulo: "segmentos atendidos", descricao: "com página própria no Agenndo" },
    { valor: 0, sufixo: "%", titulo: "de comissão", descricao: "sobre as vendas no Catallogo" },
    { valor: 24, sufixo: "h", titulo: "no ar", descricao: "todos os sistemas disponíveis a qualquer momento" },
  ],
  pessoas,
  redes: { instagram: empresa.instagram },
  textos: {},
};

/** Os textos públicos que o painel pode trocar, com o original de cada um. */
export const textosPadrao: Record<string, string> = {
  email: empresa.email,
  suporte: empresa.suporte,
  endereco: empresa.endereco,
  ...Object.fromEntries(trajetoria.flatMap((t, i) => [[`trajetoria.${i}.titulo`, t.titulo], [`trajetoria.${i}.texto`, t.texto]])),
  ...Object.fromEntries(valores.flatMap((v, i) => [[`valores.${i}.titulo`, v.titulo], [`valores.${i}.texto`, v.texto]])),
  ...Object.fromEntries(setores.map((s) => [`faz.${s.nome}`, s.faz.join(", ")])),
};
export const textoDe = (site: Site, chave: string) => site.textos[chave] ?? textosPadrao[chave] ?? "";

/** Junta o salvo com o padrão e descarta o que não faz sentido. Usado no servidor e no navegador. */
export function limparSite(bruto: unknown): Site {
  const b = (bruto ?? {}) as Partial<Site>;
  const texto = (v: unknown, reserva: string, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : reserva);
  const inteiro = (v: unknown, reserva: number, max: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max ? v : reserva);
  const redes: Site["redes"] = {};
  for (const r of Object.keys(REDES) as Rede[]) {
    const url = (b.redes ?? padrao.redes)[r];
    if (typeof url === "string" && /^https:\/\/[^\s"<>]{3,200}$/.test(url)) redes[r] = url;
  }
  return {
    numeros: padrao.numeros.map((p, i) => {
      const n = (b.numeros?.[i] ?? {}) as Partial<Numero>;
      return {
        valor: inteiro(n.valor, p.valor, 1_000_000_000),
        sufixo: typeof n.sufixo === "string" ? n.sufixo.trim().slice(0, 4) : p.sufixo,
        titulo: texto(n.titulo, p.titulo, 60),
        descricao: texto(n.descricao, p.descricao, 100),
      };
    }),
    pessoas: Object.fromEntries(Object.entries(padrao.pessoas).map(([nome, n]) => [nome, inteiro(b.pessoas?.[nome], n, 500)])),
    redes,
    textos: Object.fromEntries(
      Object.keys(textosPadrao).flatMap((k) => {
        const v = b.textos?.[k];
        return typeof v === "string" && v.trim() && v.trim() !== textosPadrao[k] ? [[k, v.trim().slice(0, 400)]] : [];
      }),
    ),
  };
}
