import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { History, LogOut, Plus, Send, ShieldCheck, Trash2, X } from "lucide-react";
import { Blocks } from "@/components/mia/Blocks";
import { BrandMark } from "@/components/mia/BrandMark";
import { localProvider, SUGGESTIONS, type MiaProvider } from "@/lib/mia-service";
import { askMia, getIntegrationStatus } from "@/lib/plaid.functions";
import { loadConversations, newId, saveConversations, type ChatMessage, type Conversation } from "@/lib/chat-store";
import { REFERENCE_DATE } from "@/lib/demo-data";
import { formatDate } from "@/lib/finance";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Chat com a Mia — mIAu Bank" },
      { name: "description", content: "Consulte contas, saldos e transações fictícias com a Mia em uma área protegida e somente leitura." },
      { property: "og:title", content: "Chat com a Mia — mIAu Bank" },
      { property: "og:description", content: "Contas, saldos e gastos explicados em linguagem simples." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const getStatus = useServerFn(getIntegrationStatus);
  const askIntegrated = useServerFn(askMia);
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [integrationVerified, setIntegrationVerified] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const statusQuery = useQuery({
    queryKey: ["plaid-integration-status"],
    queryFn: () => getStatus(),
    staleTime: 60_000,
    retry: false,
  });
  const integrated = statusQuery.data?.configured === true;

  const provider = useMemo<MiaProvider>(() => {
    if (!integrated) return localProvider;
    return {
      mode: "integrado",
      ask: async (question) => {
        const result = await askIntegrated({ data: { question } });
        if (!result.ok) throw new Error(result.message);
        setIntegrationVerified(true);
        return { ...result.reply, ai: result.ai };
      },
    };
  }, [askIntegrated, integrated]);

  useEffect(() => {
    const list = loadConversations(userId);
    const fresh: Conversation = { id: newId(), title: "Nova conversa", createdAt: Date.now(), messages: [] };
    setConvs([fresh, ...list]);
    setActiveId(fresh.id);
    setHydrated(true);
  }, [userId]);

  useEffect(() => {
    if (hydrated) saveConversations(userId, convs);
  }, [convs, hydrated, userId]);

  const active = convs.find((c) => c.id === activeId);
  const messages = active?.messages ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  const update = (id: string, fn: (c: Conversation) => Conversation) => setConvs((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading || !active) return;
    const convId = active.id;
    const userMsg: ChatMessage = { id: newId(), role: "user", text: q, at: Date.now() };
    update(convId, (c) => ({ ...c, title: c.messages.length ? c.title : q.slice(0, 48), messages: [...c.messages, userMsg] }));
    setInput("");
    setLoading(true);
    try {
      const r = await provider.ask(q);
      update(convId, (c) => ({ ...c, messages: [...c.messages, { id: newId(), role: "assistant", text: r.text, blocks: r.blocks, source: r.source, ...(r.ai !== undefined ? { ai: r.ai } : {}), at: Date.now() }] }));
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      const message = detail.includes("Unauthorized")
        ? "Sua sessão expirou. Entre novamente para continuar."
        : detail || "Não consegui processar sua pergunta agora. Tente novamente em instantes.";
      update(convId, (c) => ({ ...c, messages: [...c.messages, { id: newId(), role: "assistant", text: message, error: true, at: Date.now() }] }));
    } finally {
      setLoading(false);
    }
  }

  function newConversation() {
    const empty = convs.find((c) => c.messages.length === 0);
    if (empty) setActiveId(empty.id);
    else {
      const c: Conversation = { id: newId(), title: "Nova conversa", createdAt: Date.now(), messages: [] };
      setConvs((cs) => [c, ...cs]);
      setActiveId(c.id);
    }
    setHistoryOpen(false);
  }

  function remove(id: string) {
    setConvs((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) newConversation();
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const past = convs.filter((c) => c.messages.length > 0);
  const modeLabel = integrationVerified ? "Integração ativa · Dados fictícios" : integrated ? "Plaid Sandbox · pronta para consultar" : "Demonstração · Dados fictícios";

  const sidebar = (
    <div className="flex h-full flex-col">
      <button type="button" onClick={newConversation} className="m-3 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
        <Plus className="h-4 w-4" /> Nova conversa
      </button>
      <p className="px-4 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Histórico</p>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-3" aria-label="Histórico de conversas">
        {past.length === 0 && <p className="px-2 text-sm text-muted-foreground">Suas conversas aparecem aqui.</p>}
        {past.map((c) => (
          <div key={c.id} className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-lg ${c.id === activeId ? "bg-accent" : "hover:bg-muted"}`}>
            <button type="button" onClick={() => { setActiveId(c.id); setHistoryOpen(false); }} className="min-w-0 px-3 py-2 text-left">
              <span className="block truncate text-sm">{c.title}</span>
              <span className="text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleDateString("pt-BR")}</span>
            </button>
            <button type="button" aria-label={`Apagar conversa ${c.title}`} onClick={() => remove(c.id)} className="mr-1 rounded-md p-1.5 text-muted-foreground opacity-60 hover:bg-background hover:opacity-100">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-xl border bg-card p-3 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5 font-medium text-foreground"><ShieldCheck className="h-3.5 w-3.5 text-primary" /> {integrated ? "Plaid Sandbox" : "Modo local"}</p>
        <p className="mt-1">{integrated ? "Consultas iniciadas por você, credenciais protegidas no servidor e operações somente de leitura." : "Amostra fictícia de 4 contas e 12 transações. Não conectado à Plaid. Somente leitura."}</p>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh bg-background">
      <aside className="hidden w-72 shrink-0 border-r bg-card/50 md:block">{sidebar}</aside>
      {historyOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Fechar histórico" className="absolute inset-0 bg-foreground/30" onClick={() => setHistoryOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-80 max-w-[85%] bg-background shadow-xl">
            <button type="button" aria-label="Fechar painel de histórico" onClick={() => setHistoryOpen(false)} className="absolute right-2 top-2 rounded-md p-2 hover:bg-muted"><X className="h-4 w-4" /></button>
            <div className="h-full pt-8">{sidebar}</div>
          </aside>
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b bg-card px-4 py-3 sm:flex sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark />
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold leading-tight">mIAu Bank</h1>
              <p className="truncate text-xs text-muted-foreground">{integrated ? "Últimos 180 dias · Plaid Sandbox" : `Referência ${formatDate(REFERENCE_DATE)} · amostra local`}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground sm:inline">{modeLabel}</span>
            <button type="button" aria-label="Abrir histórico" onClick={() => setHistoryOpen(true)} className="rounded-lg p-2 hover:bg-muted md:hidden"><History className="h-5 w-5" /></button>
            <button type="button" aria-label="Sair da conta" onClick={() => void signOut()} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><LogOut className="h-5 w-5" /></button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
            <p className="text-center text-xs text-muted-foreground sm:hidden">{modeLabel}</p>
            {hydrated && (
              <div className="flex gap-3">
                <BrandMark className="h-8 w-8" />
                <div className="min-w-0 flex-1">
                  <div className="rounded-2xl rounded-tl-sm border bg-card px-4 py-3 shadow-xs">
                    <p>Olá! Sou a Mia. O que você quer entender sobre suas finanças?</p>
                  </div>
                  {messages.length === 0 && <Blocks blocks={[{ kind: "suggestions", items: SUGGESTIONS }]} onSuggest={send} />}
                </div>
              </div>
            )}
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-primary-foreground">{m.text}</div>
                </div>
              ) : (
                <div key={m.id} className="flex gap-3">
                  <BrandMark className="h-8 w-8" />
                  <div className="min-w-0 flex-1">
                    <div className={`rounded-2xl rounded-tl-sm border px-4 py-3 ${m.error ? "border-destructive/40 bg-destructive/5 text-destructive" : "bg-card"}`}>
                      <p className="leading-relaxed">{m.text}</p>
                    </div>
                    {m.blocks && <Blocks blocks={m.blocks} onSuggest={send} />}
                    {m.source && <p className="mt-2 text-xs text-muted-foreground">Fonte: {m.source}{m.ai === true ? " · explicação por IA" : ""}</p>}
                  </div>
                </div>
              ),
            )}
            {loading && (
              <div className="flex gap-3" role="status" aria-label="Mia está consultando">
                <BrandMark className="h-8 w-8" />
                <div className="flex items-center gap-1 rounded-2xl border bg-card px-4 py-3">
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-primary/60" style={{ animationDelay: `${i * 120}ms` }} />)}
                  <span className="ml-2 text-sm text-muted-foreground">{integrated ? "Consultando a Plaid e preparando a explicação…" : "Consultando a amostra…"}</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <form className="border-t bg-card px-4 py-3" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
          <div className="mx-auto flex max-w-3xl items-end gap-2">
            <label htmlFor="msg" className="sr-only">Mensagem para a Mia</label>
            <textarea
              id="msg"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); }
              }}
              placeholder="Pergunte sobre contas, saldos ou gastos…"
              className="max-h-40 min-h-11 flex-1 resize-none rounded-xl border bg-background px-4 py-2.5 outline-hidden focus:ring-2 focus:ring-ring"
            />
            <button type="submit" aria-label="Enviar" disabled={!input.trim() || loading} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40">
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mx-auto mt-1.5 max-w-3xl text-center text-xs text-muted-foreground">{integrated ? "Totais calculados pelo código · IA apenas explica · sem operações bancárias" : "Respostas geradas por regras locais sobre dados fictícios · sem IA conectada · sem operações bancárias"}</p>
        </form>
      </main>
    </div>
  );
}
