import { describe, expect, it } from "vitest";
import { lerQuadro, mudarQuadro } from "../server/planos";
import { progresso } from "../src/lib/planos";
import { bancoDeTeste } from "./banco";

describe("quadro de planos", () => {
  it("cria, move para antes de outro e calcula o progresso", async () => {
    const db = bancoDeTeste();
    expect(await mudarQuadro(db, "cartao", { coluna_id: 1, titulo: "Novo sistema", subtarefas: [{ texto: "a", feito: true }, { texto: "b" }, { texto: " " }] })).toBeNull();
    const novo = (await lerQuadro(db)).cartoes.find((c) => c.titulo === "Novo sistema")!;
    expect(progresso(novo.subtarefas)).toBe(50);
    const primeiro = (await lerQuadro(db)).cartoes.find((c) => c.coluna_id === 3)!;
    await mudarQuadro(db, "mover", { id: novo.id, coluna_id: 3, antes: primeiro.id });
    expect((await lerQuadro(db)).cartoes.filter((c) => c.coluna_id === 3)[0]!.id).toBe(novo.id);
  });
  it("não apaga coluna com cartões", async () => {
    const db = bancoDeTeste();
    expect(await mudarQuadro(db, "apagar-coluna", { id: 3 })).toContain("cartões");
    expect(await mudarQuadro(db, "apagar-coluna", { id: 4 })).toBeNull();
  });
});
