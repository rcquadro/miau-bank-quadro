// Amostra local fictícia (Etapa 1). Formato inspirado nas respostas da Plaid Sandbox.
// NÃO representa as 14 contas e 48 transações do ensaio original.
export type AccountType = "depository" | "credit";

export interface Account {
  account_id: string;
  name: string;
  official_name: string | null;
  type: AccountType;
  subtype: string;
  mask: string | null;
  currency: string;
  current: number;
  available: number | null;
  limit: number | null;
}

export interface Transaction {
  transaction_id: string;
  account_id: string;
  date: string; // AAAA-MM-DD
  name: string;
  amount: number; // Plaid: positivo = saída, negativo = entrada
  currency: string;
  category: string;
  pending: boolean;
}

export const REFERENCE_DATE = "2026-09-25";
export const INSTITUTION = "Plaid Sandbox (instituição de teste)";

export const accounts: Account[] = [
  { account_id: "chk", name: "Plaid Checking", official_name: "Plaid Gold Standard 0% Interest Checking", type: "depository", subtype: "checking", mask: "0000", currency: "USD", current: 110, available: 100, limit: null },
  { account_id: "sav", name: "Plaid Saving", official_name: "Plaid Silver Standard 0.1% Interest Saving", type: "depository", subtype: "savings", mask: "1111", currency: "USD", current: 210, available: 200, limit: null },
  { account_id: "cc", name: "Plaid Credit Card", official_name: "Plaid Diamond 12.5% APR Interest Credit Card", type: "credit", subtype: "credit card", mask: "3333", currency: "USD", current: 410, available: null, limit: null },
  { account_id: "biz", name: "Plaid Business Credit Card", official_name: null, type: "credit", subtype: "credit card", mask: "9999", currency: "USD", current: 5020, available: 4980, limit: null },
];

export const transactions: Transaction[] = [
  { transaction_id: "t01", account_id: "chk", date: "2026-09-24", name: "Starbucks", amount: 4.33, currency: "USD", category: "FOOD_AND_DRINK", pending: true },
  { transaction_id: "t02", account_id: "cc", date: "2026-09-23", name: "McDonald's", amount: 12, currency: "USD", category: "FOOD_AND_DRINK", pending: false },
  { transaction_id: "t03", account_id: "chk", date: "2026-09-22", name: "Uber 063015 SF**POOL**", amount: 5.4, currency: "USD", category: "TRANSPORTATION", pending: false },
  { transaction_id: "t04", account_id: "chk", date: "2026-09-20", name: "CREDIT CARD 3333 PAYMENT", amount: 25, currency: "USD", category: "LOAN_PAYMENTS", pending: false },
  { transaction_id: "t05", account_id: "sav", date: "2026-09-18", name: "Transfer from Checking", amount: -25, currency: "USD", category: "TRANSFER_IN", pending: false },
  { transaction_id: "t06", account_id: "chk", date: "2026-09-18", name: "Transfer to Saving", amount: 25, currency: "USD", category: "TRANSFER_OUT", pending: false },
  { transaction_id: "t07", account_id: "chk", date: "2026-09-15", name: "United Airlines", amount: 500, currency: "USD", category: "TRAVEL", pending: false },
  { transaction_id: "t08", account_id: "biz", date: "2026-09-14", name: "KFC", amount: 500, currency: "USD", category: "FOOD_AND_DRINK", pending: false },
  { transaction_id: "t09", account_id: "cc", date: "2026-09-12", name: "Tectra Inc", amount: 500, currency: "USD", category: "GENERAL_MERCHANDISE", pending: false },
  { transaction_id: "t10", account_id: "chk", date: "2026-09-10", name: "INTRST PYMNT", amount: -4.22, currency: "USD", category: "INCOME", pending: false },
  { transaction_id: "t11", account_id: "chk", date: "2026-09-05", name: "SparkFun", amount: 89.4, currency: "USD", category: "GENERAL_MERCHANDISE", pending: false },
  { transaction_id: "t12", account_id: "cc", date: "2026-09-02", name: "Touchstone Climbing", amount: 78.5, currency: "USD", category: "ENTERTAINMENT", pending: false },
];
