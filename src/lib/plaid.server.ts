// Somente servidor. Único ambiente permitido: Plaid Sandbox. Apenas operações de leitura.
import type { Account, Transaction } from "./demo-data";

const BASE = "https://sandbox.plaid.com";

export type PlaidErrorKind = "not_configured" | "product_not_ready" | "auth" | "unavailable" | "unknown";
export class PlaidError extends Error {
  constructor(public kind: PlaidErrorKind, message: string) { super(message); }
}

function creds() {
  const client_id = process.env["PLAID_CLIENT_ID"];
  const secret = process.env["PLAID_SECRET"];
  const access_token = process.env["PLAID_ACCESS_TOKEN"];
  if (!client_id || !secret || !access_token) throw new PlaidError("not_configured", "missing");
  return { client_id, secret, access_token };
}

export function plaidConfigured(): boolean {
  return Boolean(process.env["PLAID_CLIENT_ID"] && process.env["PLAID_SECRET"] && process.env["PLAID_ACCESS_TOKEN"]);
}

async function call<T>(path: "/accounts/get" | "/transactions/get", body: Record<string, unknown>): Promise<T> {
  let last: PlaidError = new PlaidError("unavailable", "no attempt");
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 800 * attempt));
    let res: Response;
    try {
      res = await fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...creds(), ...body }) });
    } catch {
      last = new PlaidError("unavailable", "network");
      continue;
    }
    const json = (await res.json().catch(() => ({}))) as { error_code?: string; error_type?: string };
    if (res.ok) return json as T;
    console.error("Plaid error", path, res.status, json.error_type, json.error_code);
    if (json.error_code === "PRODUCT_NOT_READY") { last = new PlaidError("product_not_ready", "not ready"); continue; }
    if (json.error_type === "INVALID_INPUT" || json.error_code === "INVALID_ACCESS_TOKEN" || json.error_code === "INVALID_API_KEYS" || res.status === 401) throw new PlaidError("auth", "auth");
    if (res.status >= 500 || res.status === 429) { last = new PlaidError("unavailable", String(res.status)); continue; }
    throw new PlaidError("unknown", String(res.status));
  }
  throw last;
}

interface PAccount { account_id: string; name: string; official_name: string | null; type: string; subtype: string | null; mask: string | null; balances: { current: number | null; available: number | null; limit: number | null; iso_currency_code: string | null; unofficial_currency_code: string | null } }
interface PTx { transaction_id: string; account_id: string; date: string; name: string; merchant_name?: string | null; amount: number; iso_currency_code: string | null; unofficial_currency_code: string | null; pending: boolean; personal_finance_category?: { primary?: string } | null }

export async function fetchAccounts(): Promise<Account[]> {
  const r = await call<{ accounts: PAccount[] }>("/accounts/get", {});
  return r.accounts.map((a) => ({
    account_id: a.account_id,
    name: a.name,
    official_name: a.official_name,
    type: a.type === "credit" || a.type === "loan" ? "credit" : "depository",
    subtype: a.subtype ?? "",
    mask: a.mask,
    currency: a.balances.iso_currency_code ?? a.balances.unofficial_currency_code ?? "",
    current: a.balances.current ?? 0,
    available: a.balances.available,
    limit: a.balances.limit,
  }));
}

/** Percorre todas as páginas de /transactions/get. */
export async function fetchTransactions(start: string, end: string): Promise<Transaction[]> {
  const out: Transaction[] = [];
  let total = Infinity;
  while (out.length < total) {
    const r = await call<{ transactions: PTx[]; total_transactions: number }>("/transactions/get", { start_date: start, end_date: end, options: { count: 500, offset: out.length } });
    total = r.total_transactions;
    if (r.transactions.length === 0) break;
    for (const t of r.transactions)
      out.push({
        transaction_id: t.transaction_id,
        account_id: t.account_id,
        date: t.date,
        name: t.merchant_name ?? t.name,
        amount: t.amount,
        currency: t.iso_currency_code ?? t.unofficial_currency_code ?? "",
        category: t.personal_finance_category?.primary ?? "",
        pending: t.pending,
      });
  }
  return out;
}
