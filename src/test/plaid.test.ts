import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchTransactions } from "@/lib/plaid.server";

const transaction = (id: string) => ({
  transaction_id: id,
  account_id: "chk",
  date: "2026-09-25",
  name: id,
  merchant_name: null,
  amount: 10,
  iso_currency_code: "USD",
  unofficial_currency_code: null,
  pending: false,
  personal_finance_category: { primary: "FOOD_AND_DRINK" },
});

describe("paginação da Plaid Sandbox", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("percorre todas as páginas usando a quantidade recebida", async () => {
    vi.stubEnv("PLAID_CLIENT_ID", "test-client");
    vi.stubEnv("PLAID_SECRET", "test-secret");
    vi.stubEnv("PLAID_ACCESS_TOKEN", "access-sandbox-test");
    const offsets: number[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { options: { offset: number } };
      const offset = body.options.offset;
      offsets.push(offset);
      return new Response(JSON.stringify({
        transactions: [transaction(offset === 0 ? "page-one" : "page-two")],
        total_transactions: 2,
      }), { status: 200, headers: { "content-type": "application/json" } });
    }));

    const result = await fetchTransactions("2026-06-01", "2026-09-25");
    expect(result.map((item) => item.transaction_id)).toEqual(["page-one", "page-two"]);
    expect(offsets).toEqual([0, 1]);
  });
});
