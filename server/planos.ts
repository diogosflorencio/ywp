// Quadro de planos: colunas, cartões com subtarefas e a ordem de cada um.
import type { Banco } from "./tipos";
import type { Cartao, Coluna, Quadro } from "../src/lib/planos";

export async function lerQuadro(db: Banco): Promise<Quadro> {
  const colunas = (await db.prepare("SELECT * FROM planos_colunas ORDER BY ordem, id").all<Coluna>()).results;
  const cartoes = (await db.prepare("SELECT * FROM planos_cartoes ORDER BY ordem, id").all<Omit<Cartao, "subtarefas"> & { subtarefas: string }>()).results;
  return { colunas, cartoes: cartoes.map((c) => ({ ...c, subtarefas: JSON.parse(c.subtarefas) })) };
}

type Corpo = Record<string, unknown>;
const texto = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const proxima = async (db: Banco, tabela: "planos_colunas" | "planos_cartoes") =>
  ((await db.prepare(`SELECT MAX(ordem) AS m FROM ${tabela}`).all<{ m: number | null }>()).results[0]?.m ?? 0) + 1;

/** Aplica uma mudança no quadro. Devolve a mensagem do erro, se houver. */
export async function mudarQuadro(db: Banco, acao: string, c: Corpo): Promise<string | null> {
  const id = Number(c.id) || 0;
  const q = await lerQuadro(db);
  const temColuna = (n: number) => q.colunas.some((x) => x.id === n);

  if (acao === "coluna") {
    const nome = texto(c.nome, 60);
    if (!nome) return "Dê um nome à coluna.";
    if (id) await db.prepare("UPDATE planos_colunas SET nome = ? WHERE id = ?").bind(nome, id).run();
    else await db.prepare("INSERT INTO planos_colunas (nome, ordem) VALUES (?, ?)").bind(nome, await proxima(db, "planos_colunas")).run();
    return null;
  }
  if (acao === "ordenar-coluna") {
    const ids = q.colunas.map((x) => x.id);
    const i = ids.indexOf(id);
    const j = i + (c.lado === -1 ? -1 : 1);
    if (i < 0 || j < 0 || j >= ids.length) return null;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    for (const [ordem, x] of ids.entries()) await db.prepare("UPDATE planos_colunas SET ordem = ? WHERE id = ?").bind(ordem + 1, x).run();
    return null;
  }
  if (acao === "apagar-coluna") {
    if (q.cartoes.some((x) => x.coluna_id === id)) return "Mova ou apague os cartões antes.";
    await db.prepare("DELETE FROM planos_colunas WHERE id = ?").bind(id).run();
    return null;
  }
  if (acao === "cartao") {
    const titulo = texto(c.titulo, 120);
    const coluna = Number(c.coluna_id);
    if (!titulo) return "Dê um título ao cartão.";
    if (!temColuna(coluna)) return "Coluna não encontrada.";
    const detalhes = texto(c.detalhes, 2000) || null;
    const prazo = /^\d{4}-\d{2}-\d{2}$/.test(String(c.prazo ?? "")) ? String(c.prazo) : null;
    const subtarefas = JSON.stringify(
      (Array.isArray(c.subtarefas) ? c.subtarefas : []).slice(0, 50)
        .map((s: Corpo) => ({ texto: texto(s?.texto, 160), feito: s?.feito === true }))
        .filter((s) => s.texto),
    );
    if (id) await db.prepare("UPDATE planos_cartoes SET titulo = ?, detalhes = ?, prazo = ?, subtarefas = ? WHERE id = ?").bind(titulo, detalhes, prazo, subtarefas, id).run();
    else await db.prepare("INSERT INTO planos_cartoes (coluna_id, titulo, detalhes, prazo, subtarefas, ordem) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(coluna, titulo, detalhes, prazo, subtarefas, await proxima(db, "planos_cartoes")).run();
    return null;
  }
  if (acao === "mover") {
    const coluna = Number(c.coluna_id);
    if (!temColuna(coluna) || !q.cartoes.some((x) => x.id === id)) return "Cartão ou coluna não encontrado.";
    const destino = q.cartoes.filter((x) => x.coluna_id === coluna && x.id !== id).map((x) => x.id);
    const antes = destino.indexOf(Number(c.antes));
    destino.splice(antes < 0 ? destino.length : antes, 0, id);
    await db.prepare("UPDATE planos_cartoes SET coluna_id = ? WHERE id = ?").bind(coluna, id).run();
    for (const [ordem, x] of destino.entries()) await db.prepare("UPDATE planos_cartoes SET ordem = ? WHERE id = ?").bind(ordem + 1, x).run();
    return null;
  }
  if (acao === "apagar-cartao") {
    await db.prepare("DELETE FROM planos_cartoes WHERE id = ?").bind(id).run();
    return null;
  }
  return "Ação desconhecida.";
}
