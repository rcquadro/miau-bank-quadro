import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { answer, type Reply } from "./mia-service";
import { formatDate } from "./finance";

export const getIntegrationStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { plaidConfigured } = await import("./plaid.server");
    return { configured: plaidConfigured() };
  });

export type MiaResult =
  | { ok: true; reply: Reply; ai: boolean }
  | { ok: false; message: string };

const MESSAGES: Record<string, string> = {
  not_configured: "A integração com a Plaid Sandbox ainda não foi configurada. Enquanto isso, você pode usar a amostra local.",
  product_not_ready: "A Plaid ainda está preparando as transações deste Item de teste. Tente de novo em alguns minutos.",
  auth: "As credenciais da Plaid Sandbox foram recusadas. Elas precisam ser revisadas nas configurações do projeto.",
  unavailable: "A Plaid Sandbox não respondeu depois de algumas tentativas. Tente novamente em instantes.",
  unknown: "Não consegui consultar a Plaid Sandbox agora.",
};

export const askMia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ question: z.string().trim().min(1).max(500) }).parse(input))
  .handler(async ({ data }): Promise<MiaResult> => {
    const { fetchAccounts, fetchTransactions, PlaidError } = await import("./plaid.server");
    try {
      const endDate = new Date();
      const startDate = new Date(endDate);
      startDate.setUTCDate(startDate.getUTCDate() - 179);
      const start = startDate.toISOString().slice(0, 10);
      const end = endDate.toISOString().slice(0, 10);
      const [accounts, transactions] = await Promise.all([fetchAccounts(), fetchTransactions(start, end)]);
      const source = `Plaid Sandbox · dados fictícios · ${formatDate(start)} a ${formatDate(end)}`;
      const calculated = answer(data.question, { accounts, transactions, source });
      const hasFinancialData = calculated.blocks.some((block) => block.kind !== "suggestions");
      const explanation = hasFinancialData
        ? await (await import("./mia-ai.server")).explainCalculatedReply(data.question, calculated.text)
        : null;
      const reply: Reply = {
        ...calculated,
        text: explanation ? `${calculated.text} ${explanation}` : calculated.text,
        source: hasFinancialData && !explanation ? `${source} · IA indisponível; cálculo preservado` : source,
      };
      return { ok: true, reply, ai: explanation !== null };
    } catch (error) {
      const kind = error instanceof PlaidError ? error.kind : "unknown";
      if (!(error instanceof PlaidError)) console.error(error);
      return { ok: false, message: MESSAGES[kind] ?? MESSAGES["unknown"] ?? "" };
    }
  });
