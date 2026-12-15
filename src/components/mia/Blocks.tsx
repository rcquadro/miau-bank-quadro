import type { Block } from "@/lib/mia-service";
import { categoryLabel, formatDate, formatMoney, NOT_INFORMED } from "@/lib/finance";
import type { Account } from "@/lib/demo-data";

const typeLabel = (a: Account) => (a.type === "credit" ? "Cartão de crédito" : a.subtype === "savings" ? "Poupança" : "Conta corrente");

export function Blocks({ blocks, onSuggest }: { blocks: Block[]; onSuggest: (s: string) => void }) {
  return (
    <div className="mt-3 space-y-3">
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} onSuggest={onSuggest} />
      ))}
    </div>
  );
}

function Card({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {title && <div className="border-b bg-muted/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</div>}
      {children}
    </div>
  );
}

function BlockView({ block: b, onSuggest }: { block: Block; onSuggest: (s: string) => void }) {
  switch (b.kind) {
    case "accounts":
      return (
        <Card title="Contas">
          <ul className="divide-y">
            {b.accounts.map((a) => (
              <li key={a.account_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.official_name ?? NOT_INFORMED} · final {a.mask ?? NOT_INFORMED}</p>
                </div>
                <div className="shrink-0 text-right text-xs">
                  <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">{typeLabel(a)}</span>
                  <p className="mt-1 text-muted-foreground">{a.currency}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      );
    case "balances": {
      const cur = Object.keys(b.summary)[0] ?? "USD";
      const usd = b.summary[cur];
      return (
        <div className="space-y-3">
          {usd && (
            <div className="grid gap-2 sm:grid-cols-3">
              <Stat label="Dinheiro disponível" value={formatMoney(usd.cash, cur)} tone="positive" hint="Contas de depósito" />
              <Stat label="Dívida em cartões" value={formatMoney(usd.debt, cur)} tone="warning" hint="Não é dinheiro disponível" />
              <Stat label="Crédito disponível" value={formatMoney(usd.credit, cur)} hint={usd.creditMissing ? `${usd.creditMissing} cartão: ${NOT_INFORMED}` : "Limite livre informado"} />
            </div>
          )}
          <Card title="Saldo por conta">
            <ul className="divide-y">
              {b.accounts.map((a) => (
                <li key={a.account_id} className="px-4 py-3">
                  <p className="font-medium">{a.name} <span className="text-xs font-normal text-muted-foreground">· {typeLabel(a)}</span></p>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">{a.type === "credit" ? "Saldo devedor" : "Saldo atual"}</p>
                      <p className={a.type === "credit" ? "font-semibold text-warning" : "font-semibold"}>{formatMoney(a.current, a.currency)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{a.type === "credit" ? "Crédito disponível" : "Disponível"}</p>
                      <p className="font-semibold">{formatMoney(a.available, a.currency)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      );
    }
    case "transactions":
      return (
        <Card title={b.title}>
          <ul className="divide-y">
            {b.transactions.map((t) => (
              <li key={t.transaction_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDate(t.date)} · {t.accountName} · {categoryLabel(t.category)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={t.amount < 0 ? "font-semibold text-positive" : "font-semibold"}>
                    {t.amount < 0 ? "+ " : "− "}
                    {formatMoney(Math.abs(t.amount), t.currency)}
                  </p>
                  <p className="text-xs text-muted-foreground">{t.pending ? "Pendente" : t.amount < 0 ? "Entrada" : "Saída"}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      );
    case "categories": {
      const max = Math.max(1, ...b.rows.map((r) => r.confirmed + r.pending));
      return (
        <Card title="Saídas por categoria">
          <ul className="space-y-3 px-4 py-3">
            {b.rows.map((r) => (
              <li key={r.category}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    {r.label}
                    {!r.isSpending && <span className="ml-1 text-xs text-muted-foreground">(não é consumo)</span>}
                  </span>
                  <span className="shrink-0 font-semibold">{formatMoney(r.confirmed, b.currency)}</span>
                </div>
                <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-muted">
                  <div className={r.isSpending ? "bg-primary" : "bg-muted-foreground/40"} style={{ width: `${(r.confirmed / max) * 100}%` }} />
                  <div className="bg-warning/70" style={{ width: `${(r.pending / max) * 100}%` }} />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {r.count} registro(s){r.pending ? ` · ${formatMoney(r.pending, b.currency)} pendente` : ""}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      );
    }
    case "stats":
      return (
        <div className="grid gap-2 sm:grid-cols-3">
          {b.items.map((s) => (
            <Stat key={s.label} label={s.label} value={s.value} {...(s.hint ? { hint: s.hint } : {})} />
          ))}
        </div>
      );
    case "suggestions":
      return (
        <div className="flex flex-wrap gap-2">
          {b.items.map((s) => (
            <button key={s} type="button" onClick={() => onSuggest(s)} className="rounded-full border border-primary/25 bg-card px-3 py-1.5 text-sm text-primary transition-colors hover:bg-accent">
              {s}
            </button>
          ))}
        </div>
      );
    case "note":
      return <p className="text-xs text-muted-foreground">{b.text}</p>;
  }
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "positive" | "warning" }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-lg font-semibold ${tone === "positive" ? "text-positive" : tone === "warning" ? "text-warning" : ""}`}>{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
