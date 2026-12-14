import { describe, expect, it } from "vitest";
import { accounts, transactions } from "../lib/demo-data";
import { balanceSummary, byCategory, formatMoney, totals } from "../lib/finance";

describe("regras financeiras", () => {
  it("formata USD sem converter", () => expect(formatMoney(110, "USD")).toBe("US$ 110,00"));
  it("campo ausente vira Não informado", () => expect(formatMoney(null, "USD")).toBe("Não informado"));
  it("dívida não é dinheiro disponível", () => {
    const s = balanceSummary(accounts)["USD"];
    expect(s?.cash).toBe(300);
    expect(s?.debt).toBe(5430);
    expect(s?.credit).toBe(4980);
  });
  it("positivo é saída, negativo é entrada, pendentes separados", () => {
    const t = totals(transactions);
    expect(t.confirmedIn).toBe(29.22);
    expect(t.pendingOut).toBe(4.33);
    expect(t.pendingCount).toBe(1);
  });
  it("transferências não contam como consumo", () => {
    const r = byCategory(transactions).find((c) => c.category === "TRANSFER_OUT");
    expect(r?.isSpending).toBe(false);
  });
});
