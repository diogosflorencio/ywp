// Guarda o que cada sistema conta em GET /api/ywp/funil e devolve ao painel.
import type { Etapa, Funil, LinhaFunil } from "../src/lib/funil";
import { gravarConfig, lerConfig } from "./dados";
import type { Banco } from "./tipos";

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const CHAVE = /^[a-z0-9_]{1,30}$/;
const MAXIMO = 20_000;

/** Aceita só o formato combinado. O resto é descartado. */
export function conferirFunil(recebido: unknown): { etapas: Etapa[]; linhas: Omit<LinhaFunil, "sistema">[] } {
  const r = (recebido ?? {}) as { etapas?: unknown; dias?: unknown };
  if (!Array.isArray(r.etapas) || !Array.isArray(r.dias)) throw new Error("funil em formato inesperado");
  const etapas = r.etapas.slice(0, 12).flatMap((e: Partial<Etapa>) =>
    typeof e?.chave === "string" && CHAVE.test(e.chave) && typeof e.nome === "string" && e.nome.trim() ? [{ chave: e.chave, nome: e.nome.trim().slice(0, 40) }] : []
  );
  // linhas repetidas são somadas
  const somadas = new Map<string, Omit<LinhaFunil, "sistema">>();
  for (const l of r.dias.slice(0, MAXIMO) as Partial<LinhaFunil>[]) {
    const quantidade = Math.round(Number(l?.quantidade));
    if (!DIA.test(String(l?.dia)) || !CHAVE.test(String(l?.etapa)) || !(quantidade >= 0)) continue;
    const origem = CHAVE.test(String(l.origem)) ? String(l.origem) : "sem_origem";
    const motivo = typeof l.motivo === "string" ? l.motivo.trim().slice(0, 80) : "";
    const chave = [l.dia, l.etapa, origem, motivo].join("|");
    const antes = somadas.get(chave);
    somadas.set(chave, { dia: l.dia!, etapa: l.etapa!, origem, motivo, quantidade: quantidade + (antes?.quantidade ?? 0) });
  }
  return { etapas, linhas: [...somadas.values()] };
}

export async function gravarFunil(db: Banco, sistema: string, recebido: unknown) {
  const { etapas, linhas } = conferirFunil(recebido);
  const campo = (nome: string) => `json_extract(value, '$.${nome}')`;
  // uma consulta só, pelo limite de consultas do D1
  await db
    .prepare(
      `INSERT INTO funil (sistema, dia, etapa, origem, motivo, quantidade)
       SELECT ?, ${["dia", "etapa", "origem", "motivo", "quantidade"].map(campo).join(", ")} FROM json_each(?) WHERE true
       ON CONFLICT (sistema, dia, etapa, origem, motivo) DO UPDATE SET quantidade = excluded.quantidade`
    )
    .bind(sistema, JSON.stringify(linhas))
    .run();
  await gravarConfig(db, `funil_etapas_${sistema}`, JSON.stringify(etapas));
}

export async function lerFunil(db: Banco, desde = "0000-00-00"): Promise<Funil> {
  const [{ results }, config] = await Promise.all([
    db.prepare("SELECT * FROM funil WHERE dia >= ? ORDER BY dia").bind(desde).all<LinhaFunil>(),
    lerConfig(db),
  ]);
  const porPrefixo = (prefixo: string) => Object.entries(config).filter(([k, v]) => k.startsWith(prefixo) && v).map(([k, v]) => [k.slice(prefixo.length), v!] as const);
  return {
    linhas: results,
    etapas: Object.fromEntries(porPrefixo("funil_etapas_").map(([s, v]) => [s, JSON.parse(v) as Etapa[]])),
    erros: Object.fromEntries(porPrefixo("funil_erro_")),
  };
}
