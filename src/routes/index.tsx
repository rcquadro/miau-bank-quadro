import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, ShieldCheck, WalletCards } from "lucide-react";
import { BrandMark } from "@/components/mia/BrandMark";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "mIAu Bank — Converse sobre suas finanças" },
      { name: "description", content: "Chat educacional com a Mia para entender contas, saldos e gastos com dados fictícios da Plaid Sandbox." },
      { property: "og:title", content: "mIAu Bank — Converse sobre suas finanças" },
      { property: "og:description", content: "Entenda contas, saldos e transações em linguagem simples, com segurança e somente leitura." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <main className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <BrandMark />
          <span className="font-semibold">mIAu Bank</span>
        </div>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">Demonstração · Dados fictícios</span>
      </header>

      <section className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-14 sm:py-20 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-primary"><MessageCircle className="h-4 w-4" /> Converse com a Mia</p>
          <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Seu dinheiro explicado de um jeito mais humano.</h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">Pergunte sobre contas, saldos e gastos. A Mia organiza os dados de teste em respostas claras, sem realizar operações bancárias.</p>
          <Link to="/chat" className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
            Abrir chat seguro <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="mt-3 text-xs text-muted-foreground">Acesso protegido · somente leitura</p>
        </div>

        <div className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <BrandMark className="h-10 w-10" />
            <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm leading-relaxed">Olá! Sou a Mia. O que você quer entender sobre suas finanças?</div>
          </div>
          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3 rounded-xl border p-3"><WalletCards className="h-5 w-5 text-primary" /><span className="text-sm">Contas e saldos em linguagem simples</span></div>
            <div className="flex items-center gap-3 rounded-xl border p-3"><ShieldCheck className="h-5 w-5 text-primary" /><span className="text-sm">Cálculos transparentes, sem escrita</span></div>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Ambiente educacional com dados fictícios. Quando configurada, a origem é exclusivamente a Plaid Sandbox.</p>
        </div>
      </section>
    </main>
  );
}
