import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Account, Transaction } from "./demo-data";

export const getIntegrationStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { plaidConfigured } = await import("./plaid.server");
  return { configured: plaidConfigured() };
});

export type PlaidResult =
  | { ok: true; accounts: Account[]; transactions: Transaction[]; start: string; end: string }
  | { ok: false; message: string };

const MESSAGES: Record<string, string> = {
  not_configured: "A integração com a Plaid Sandbox ainda não foi configurada.",
  product_not_ready: "A Plaid ainda está preparando as transações deste Item de teste. Tente de novo em alguns minutos.",
  auth: "As credenciais da Plaid Sandbox foram recusadas. Elas precisam ser revisadas nas configurações do projeto.",
  unavailable: "A Plaid Sandbox não respondeu depois de algumas tentativas. Tente novamente em instantes.",
  unknown: "Não consegui consultar a Plaid Sandbox agora.",
};

export const getPlaidData = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(d))
  .handler(async ({ data }): Promise<PlaidResult> => {
    const { fetchAccounts, fetchTransactions, PlaidError } = await import("./plaid.server");
    try {
      const [accounts, transactions] = await Promise.all([fetchAccounts(), fetchTransactions(data.start, data.end)]);
      return { ok: true, accounts, transactions, start: data.start, end: data.end };
    } catch (e) {
      const kind = e instanceof PlaidError ? e.kind : "unknown";
      if (!(e instanceof PlaidError)) console.error(e);
      return { ok: false, message: MESSAGES[kind] ?? MESSAGES["unknown"] ?? "" };
    }
  });
