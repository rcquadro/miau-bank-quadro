import { describe, expect, it } from "vitest";
import { safeExplanation } from "@/lib/mia-ai.server";

describe("limite da explicação por IA", () => {
  it("aceita uma explicação curta sem números", () => {
    expect(safeExplanation("  O dinheiro disponível fica separado da dívida.  ")).toBe("O dinheiro disponível fica separado da dívida.");
  });

  it("rejeita números criados ou alterados pela IA", () => {
    expect(safeExplanation("Você gastou US$ 999,00.")).toBeNull();
    expect(safeExplanation("Foram 42 registros.")).toBeNull();
  });

  it("rejeita resposta vazia ou longa demais", () => {
    expect(safeExplanation(" ")).toBeNull();
    expect(safeExplanation("a".repeat(281))).toBeNull();
  });
});
