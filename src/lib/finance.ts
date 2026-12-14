import type { Account, Transaction } from "./demo-data";

export const NOT_INFORMED = "Não informado";

export const CATEGORY_LABELS: Record<string, string> = {
  FOOD_AND_DRINK: "Alimentação",
  TRANSPORTATION: "Transporte",
  TRAVEL: "Viagem",
  GENERAL_MERCHANDISE: "Compras",
  ENTERTAINMENT: "Lazer",
  LOAN_PAYMENTS: "Pagamento de fatura/empréstimo",
  TRANSFER_IN: "Transferência recebida",
  TRANSFER_OUT: "Transferência enviada",
  INCOME: "Rendimentos",
};

/** Categorias que movimentam dinheiro entre contas ou entradas: não contam como consumo. */
export const NON_SPENDING = new Set(["LOAN_PAYMENTS", "TRANSFER_IN", "TRANSFER_OUT", "INCOME"]);

export function categoryLabel(c: string): string {
  return CATEGORY_LABELS[c] ?? NOT_INFORMED;
}

export function formatMoney(value: number | null | undefined, currency: string | null | undefined): string {
  if (value === null || value === undefined || !currency) return NOT_INFORMED;
  const n = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(value));
  const sign = value < 0 ? "−" : "";
  if (currency === "USD") return `${sign}US$ ${n}`;
  if (currency === "BRL") return `${sign}R$ ${n}`;
  return `${sign}${currency} ${n}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Sem conversão de moeda: totais agrupados por moeda. */
export function balanceSummary(accs: Account[]) {
  const byCurrency: Record<string, { cash: number; debt: number; credit: number; creditMissing: number }> = {};
  for (const a of accs) {
    const g = (byCurrency[a.currency] ??= { cash: 0, debt: 0, credit: 0, creditMissing: 0 });
    if (a.type === "depository") g.cash = round(g.cash + (a.available ?? 0));
    else {
      g.debt = round(g.debt + a.current);
      if (a.available === null) g.creditMissing += 1;
      else g.credit = round(g.credit + a.available);
    }
  }
  return byCurrency;
}

export interface TxTotals {
  count: number;
  confirmedOut: number;
  confirmedIn: number;
  pendingOut: number;
  pendingIn: number;
  pendingCount: number;
}

export function totals(txs: Transaction[]): TxTotals {
  const t: TxTotals = { count: txs.length, confirmedOut: 0, confirmedIn: 0, pendingOut: 0, pendingIn: 0, pendingCount: 0 };
  for (const x of txs) {
    if (x.pending) {
      t.pendingCount++;
      if (x.amount > 0) t.pendingOut = round(t.pendingOut + x.amount);
      else t.pendingIn = round(t.pendingIn - x.amount);
    } else if (x.amount > 0) t.confirmedOut = round(t.confirmedOut + x.amount);
    else t.confirmedIn = round(t.confirmedIn - x.amount);
  }
  return t;
}

export interface CategoryRow { category: string; label: string; confirmed: number; pending: number; count: number; isSpending: boolean }

/** Saídas (valores positivos) por categoria, confirmadas e pendentes separadas. */
export function byCategory(txs: Transaction[]): CategoryRow[] {
  const map = new Map<string, CategoryRow>();
  for (const x of txs) {
    if (x.amount <= 0) continue;
    const r = map.get(x.category) ?? { category: x.category, label: categoryLabel(x.category), confirmed: 0, pending: 0, count: 0, isSpending: !NON_SPENDING.has(x.category) };
    if (x.pending) r.pending = round(r.pending + x.amount);
    else r.confirmed = round(r.confirmed + x.amount);
    r.count++;
    map.set(x.category, r);
  }
  return [...map.values()].sort((a, b) => b.confirmed + b.pending - (a.confirmed + a.pending));
}

export function sortRecent(txs: Transaction[]): Transaction[] {
  return [...txs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function period(txs: Transaction[]): { start: string; end: string } | null {
  if (txs.length === 0) return null;
  const ds = txs.map((t) => t.date).sort();
  return { start: ds[0] ?? "", end: ds[ds.length - 1] ?? "" };
}
