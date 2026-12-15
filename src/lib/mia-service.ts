// Camada de serviço substituível. Etapa 1: responde com a amostra local.
// Etapa 2: trocar `localProvider` por um provedor que chama um backend próprio (Plaid Sandbox).
import { accounts as demoAccounts, transactions as demoTransactions, REFERENCE_DATE, INSTITUTION, type Account, type Transaction } from "./demo-data";
import { balanceSummary, byCategory, categoryLabel, formatDate, formatMoney, period, sortRecent, totals } from "./finance";

export type Block =
  | { kind: "accounts"; accounts: Account[] }
  | { kind: "balances"; accounts: Account[]; summary: ReturnType<typeof balanceSummary> }
  | { kind: "transactions"; title: string; transactions: (Transaction & { accountName: string })[] }
  | { kind: "categories"; rows: ReturnType<typeof byCategory>; currency: string }
  | { kind: "stats"; items: { label: string; value: string; hint?: string }[] }
  | { kind: "suggestions"; items: string[] }
  | { kind: "note"; text: string };

export interface Reply { text: string; blocks: Block[]; source: string }

export const SUGGESTIONS = [
  "Mostrar minhas contas",
  "Consultar meus saldos",
  "Ver minhas últimas transações",
  "Quanto gastei com alimentação?",
  "Resumir minhas movimentações",
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export interface Dataset { accounts: Account[]; transactions: Transaction[]; source: string }

export const demoDataset: Dataset = {
  accounts: demoAccounts,
  transactions: demoTransactions,
  source: `Amostra local · ${INSTITUTION} · referência ${formatDate(REFERENCE_DATE)}`,
};

const fm = formatMoney;
function scopeLine(txs: Transaction[]) {
  const p = period(txs);
  return p
    ? `Analisei ${txs.length} ${txs.length === 1 ? "registro" : "registros"} entre ${formatDate(p.start)} e ${formatDate(p.end)}.`
    : "Nenhum registro encontrado no recorte.";
}

function filterAccount(q: string, accounts: Account[]): Account | null {
  const by = (f: (a: Account) => boolean) => accounts.find(f) ?? null;
  const n = (a: Account) => norm(a.name);
  if (/business|empresa/.test(q)) return by((a) => n(a).includes("business"));
  if (/cartao|credit/.test(q)) return by((a) => a.type === "credit" && !n(a).includes("business"));
  if (/poupanca|saving/.test(q)) return by((a) => a.subtype === "savings");
  if (/corrente|checking/.test(q)) return by((a) => a.subtype === "checking");
  return null;
}

export function answer(input: string, data: Dataset = demoDataset): Reply {
  const q = norm(input);
  const { accounts, transactions, source } = data;
  const accName = (id: string) => accounts.find((a) => a.account_id === id)?.name ?? "Não informado";
  const withName = (txs: Transaction[]) => txs.map((t) => ({ ...t, accountName: accName(t.account_id) }));
  const CUR = accounts[0]?.currency ?? "USD";

  if (/(pag(ar|amento)|transferir|enviar|pix|emprestimo|contratar|investir)/.test(q) && !/gast|transac|moviment/.test(q)) {
    return { source, text: "Não consigo fazer pagamentos, transferências, contratação de crédito ou qualquer operação bancária. Sou uma demonstração apenas de leitura e posso ajudar a entender contas, saldos e transações.", blocks: [{ kind: "suggestions", items: SUGGESTIONS }] };
  }

  if (/saldo|disponivel|divida|limite|quanto tenho/.test(q)) {
    const summary = balanceSummary(accounts);
    const usd = summary[CUR];
    const text = usd
      ? `Você tem ${fm(usd.cash, CUR)} disponíveis nas contas de depósito. Os cartões somam ${fm(usd.debt, CUR)} de dívida — isso não é dinheiro disponível. O crédito disponível informado é ${fm(usd.credit, CUR)}${usd.creditMissing ? ` (${usd.creditMissing} cartão sem crédito disponível informado)` : ""}. Valores na moeda original, sem conversão.`
      : "Não encontrei saldos.";
    return { source, text, blocks: [{ kind: "balances", accounts, summary }] };
  }

  if (/conta|contas/.test(q) && !/transac|gast|moviment/.test(q)) {
    return { source, text: `Encontrei ${accounts.length} contas .`, blocks: [{ kind: "accounts", accounts }] };
  }

  const cats: [RegExp, string][] = [
    [/aliment|comida|restaurante|lanche|cafe/, "FOOD_AND_DRINK"],
    [/transporte|uber|taxi/, "TRANSPORTATION"],
    [/viage|aereo|voo/, "TRAVEL"],
    [/compra/, "GENERAL_MERCHANDISE"],
    [/lazer|entretenimento/, "ENTERTAINMENT"],
  ];
  const cat = cats.find(([r]) => r.test(q));
  if (cat && /gast|quanto|compr|transac|despesa/.test(q)) {
    const txs = transactions.filter((t) => t.category === cat[1]);
    const t = totals(txs);
    const label = categoryLabel(cat[1]).toLowerCase();
    const text = txs.length
      ? `Com ${label}, você gastou ${fm(t.confirmedOut, CUR)} em transações confirmadas${t.pendingCount ? ` e há mais ${fm(t.pendingOut, CUR)} pendente(s)` : ""}. ${scopeLine(txs)}`
      : `Não encontrei transações de ${label} nos dados disponíveis.`;
    return { source, text, blocks: [{ kind: "stats", items: [{ label: "Confirmado", value: fm(t.confirmedOut, CUR) }, { label: "Pendente", value: fm(t.pendingOut, CUR) }, { label: "Registros", value: String(t.count) }] }, { kind: "transactions", title: categoryLabel(cat[1]), transactions: withName(sortRecent(txs)) }] };
  }

  if (/resum|moviment|categoria|para onde|gastos|gastei/.test(q)) {
    const t = totals(transactions);
    const rows = byCategory(transactions);
    const spending = rows.filter((r) => r.isSpending).reduce((s, r) => s + r.confirmed, 0);
    return {
      source,
      text: `${scopeLine(transactions)} Saíram ${fm(t.confirmedOut, CUR)} em transações confirmadas, das quais ${fm(Math.round(spending * 100) / 100, CUR)} são consumo — o restante são transferências entre contas e pagamento de fatura. Entraram ${fm(t.confirmedIn, CUR)}. ${t.pendingCount} transação pendente (${fm(t.pendingOut, CUR)}) fica fora dos totais confirmados.`,
      blocks: [
        { kind: "stats", items: [{ label: "Saídas confirmadas", value: fm(t.confirmedOut, CUR) }, { label: "Entradas confirmadas", value: fm(t.confirmedIn, CUR) }, { label: "Pendentes", value: fm(t.pendingOut, CUR), hint: `${t.pendingCount} registro(s)` }] },
        { kind: "categories", rows, currency: CUR },
      ],
    };
  }

  if (/transac|extrato|ultima|recente|lancamento/.test(q)) {
    const acc = filterAccount(q, accounts);
    const base = acc ? transactions.filter((t) => t.account_id === acc.account_id) : transactions;
    const all = /todas|tudo|completo/.test(q);
    const list = sortRecent(base).slice(0, all ? undefined : 5);
    if (list.length === 0) return { source, text: "Não encontrei transações para esse recorte.", blocks: [{ kind: "suggestions", items: SUGGESTIONS }] };
    return {
      source,
      text: `${all ? "Aqui estão as transações" : `Estas são as ${list.length} transações mais recentes`}${acc ? ` da conta ${acc.name}` : ""}. ${scopeLine(list)} Valores positivos na Plaid são saídas; mostro entradas em verde.`,
      blocks: [{ kind: "transactions", title: acc ? acc.name : "Mais recentes", transactions: withName(list) }, ...(all ? [] : [{ kind: "suggestions" as const, items: ["Ver todas as transações", "Transações do cartão de crédito", "Transações da conta corrente"] }])],
    };
  }

  return {
    source,
    text: "Ainda não consigo responder a essa pergunta com os dados disponíveis. Nesta demonstração eu consulto apenas contas, saldos e transações dos dados de teste disponíveis, sem inventar números. Experimente uma destas:",
    blocks: [{ kind: "suggestions", items: SUGGESTIONS }],
  };
}

/** Interface do provedor — a Etapa 2 implementará a mesma assinatura via servidor. */
export interface MiaProvider { mode: "local" | "integrado"; ask(question: string): Promise<Reply> }

export const localProvider: MiaProvider = {
  mode: "local",
  async ask(question) {
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 400));
    return answer(question);
  },
};
