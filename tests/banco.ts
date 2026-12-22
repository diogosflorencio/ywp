// Banco de verdade (SQLite em memória), com a mesma interface usada do D1.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { Banco, Comando } from "../server/tipos";

export function bancoDeTeste(): Banco {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0001_painel.sql", import.meta.url), "utf8"));
  const comando = (sql: string, valores: unknown[] = []): Comando => {
    const args = () => valores as (string | number | null)[];
    return {
      bind: (...v) => comando(sql, v),
      run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args()).changes) } }),
      all: async <T,>() => ({ results: db.prepare(sql).all(...args()) as T[] }),
      first: async <T,>() => (db.prepare(sql).get(...args()) as T | undefined) ?? null,
    };
  };
  return { prepare: (sql) => comando(sql) };
}
