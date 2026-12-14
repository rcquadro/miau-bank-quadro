// Camada de serviço substituível. Etapa 1: responde com a amostra local.
// Etapa 2: trocar `localProvider` por um provedor que chama um backend próprio (Plaid Sandbox).
import { accounts, transactions, REFERENCE_DATE, INSTITUTION, type Account, type Transaction } from "./demo-data";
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
const accName = (id: string) => accounts.find((a) => a.account_id === id)?.name ?? "Não informado";
const withName = (txs: Transaction[]) => txs.map((t) => ({ ...t, accountName: accName(t.account_id) }));

function scopeLine(txs: Transaction[]) {
  const p = period(txs);
  return p
    ? `Analisei ${txs.length} ${txs.length === 1 ? "registro" : "registros"} entre ${formatDate(p.start)} e ${formatDate(p.end)}.`
    : "Nenhum registro encontrado no recorte.";
}

function filterAccount(q: string): Account | null {
  if (/business|empresa/.test(q)) return accounts.find((a) => a.account_id === "biz") ?? null;
  if (/cartao|credit/.test(q)) return accounts.find((a) => a.account_id === "cc") ?? null;
  if (/poupanca|saving/.test(q)) return accounts.find((a) => a.account_id === "sav") ?? null;
  if (/corrente|checking/.test(q)) return accounts.find((a) => a.account_id === "chk") ?? null;
  return null;
}

export function answer(input: string): Reply {
  const q = norm(input);
  const source = `Amostra local · ${INSTITUTION} · referência ${formatDate(REFERENCE_DATE)}`;

  if (/(pag(ar|amento)|transferir|enviar|pix|emprestimo|contratar|investir)/.test(q) && !/gast|transac|moviment/.test(q)) {
    return { source, text: "Não consigo fazer pagamentos, transferências, contratação de crédito ou qualquer operação bancária. Sou uma demonstração apenas de leitura e posso ajudar a entender contas, saldos e transações.", blocks: [{ kind: "suggestions", items: SUGGESTIONS }] };
  }

  if (/saldo|disponivel|divida|limite|quanto tenho/.test(q)) {
    const summary = balanceSummary(accounts);
    const usd = summary["USD"];
    const text = usd
      ? `Você tem ${formatMoney(usd.cash, "USD")} disponíveis nas contas de depósito. Os cartões somam ${formatMoney(usd.debt, "USD")} de dívida — isso não é dinheiro disponível. O crédito disponível informado é ${formatMoney(usd.credit, "USD")}${usd.creditMissing ? ` (${usd.creditMissing} cartão sem crédito disponível informado)` : ""}. Valores em dólar, sem conversão.`
      : "Não encontrei saldos.";
    return { source, text, blocks: [{ kind: "balances", accounts, summary }] };
  }

  if (/conta|contas/.test(q) && !/transac|gast|moviment/.test(q)) {
    return { source, text: `Encontrei ${accounts.length} contas nesta amostra de demonstração, todas em dólar (USD).`, blocks: [{ kind: "accounts", accounts }] };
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
      ? `Com ${label}, você gastou ${formatMoney(t.confirmedOut, "USD")} em transações confirmadas${t.pendingCount ? ` e há mais ${formatMoney(t.pendingOut, "USD")} pendente(s)` : ""}. ${scopeLine(txs)}`
      : `Não encontrei transações de ${label} na amostra.`;
    return { source, text, blocks: [{ kind: "stats", items: [{ label: "Confirmado", value: formatMoney(t.confirmedOut, "USD") }, { label: "Pendente", value: formatMoney(t.pendingOut, "USD") }, { label: "Registros", value: String(t.count) }] }, { kind: "transactions", title: categoryLabel(cat[1]), transactions: withName(sortRecent(txs)) }] };
  }

  if (/resum|moviment|categoria|para onde|gastos|gastei/.test(q)) {
    const t = totals(transactions);
    const rows = byCategory(transactions);
    const spending = rows.filter((r) => r.isSpending).reduce((s, r) => s + r.confirmed, 0);
    return {
      source,
      text: `${scopeLine(transactions)} Saíram ${formatMoney(t.confirmedOut, "USD")} em transações confirmadas, das quais ${formatMoney(Math.round(spending * 100) / 100, "USD")} são consumo — o restante são transferências entre contas e pagamento de fatura. Entraram ${formatMoney(t.confirmedIn, "USD")}. ${t.pendingCount} transação pendente (${formatMoney(t.pendingOut, "USD")}) fica fora dos totais confirmados.`,
      blocks: [
        { kind: "stats", items: [{ label: "Saídas confirmadas", value: formatMoney(t.confirmedOut, "USD") }, { label: "Entradas confirmadas", value: formatMoney(t.confirmedIn, "USD") }, { label: "Pendentes", value: formatMoney(t.pendingOut, "USD"), hint: `${t.pendingCount} registro(s)` }] },
        { kind: "categories", rows, currency: "USD" },
      ],
    };
  }

  if (/transac|extrato|ultima|recente|lancamento/.test(q)) {
    const acc = filterAccount(q);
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
    text: "Ainda não consigo responder a essa pergunta com os dados disponíveis. Nesta demonstração eu consulto apenas contas, saldos e transações de uma amostra fictícia, sem inventar números. Experimente uma destas:",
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
