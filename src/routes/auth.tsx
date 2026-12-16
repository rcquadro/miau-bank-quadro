import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/mia/BrandMark";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — mIAu Bank" },
      { name: "description", content: "Acesse com segurança o chat educacional do mIAu Bank." },
      { property: "og:title", content: "Entrar — mIAu Bank" },
      { property: "og:description", content: "Acesse com segurança o chat educacional do mIAu Bank." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [pending, setPending] = useState<"google" | "lovable" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) void navigate({ to: "/chat", replace: true });
    });
    return () => { active = false; };
  }, [navigate]);

  async function signIn(provider: "google" | "lovable") {
    setPending(provider);
    setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) {
        setError("Não foi possível iniciar o acesso. Tente novamente.");
        setPending(null);
        return;
      }
      if (!result.redirected) await navigate({ to: "/chat", replace: true });
    } catch {
      setError("Não foi possível iniciar o acesso. Verifique sua conexão e tente novamente.");
      setPending(null);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border bg-card p-6 shadow-sm sm:p-8" aria-labelledby="auth-title">
        <BrandMark className="h-12 w-12" />
        <p className="mt-5 text-sm font-semibold text-primary">mIAu Bank</p>
        <h1 id="auth-title" className="mt-1 text-2xl font-bold tracking-tight">Que bom ter você por aqui.</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Entre para conversar com a Mia e entender seus dados de teste com segurança.</p>

        <div className="mt-7 space-y-3">
          <Button
            type="button"
            className="h-12 w-full rounded-xl border text-sm font-medium shadow-none"
            style={{ backgroundColor: "#FFFFFF", borderColor: "#747775", color: "#1F1F1F" }}
            disabled={pending !== null}
            onClick={() => void signIn("google")}
          >
            <GoogleLogo />
            {pending === "google" ? "Abrindo o Google…" : "Continuar com Google"}
          </Button>
          <Button type="button" variant="outline" className="h-12 w-full rounded-xl shadow-none" disabled={pending !== null} onClick={() => void signIn("lovable")}>
            <LovableMark className="h-[18px] w-[18px]" />
            {pending === "lovable" ? "Abrindo a Lovable…" : "Continuar com Lovable"}
          </Button>
        </div>

        {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          Ambiente educacional, somente leitura. Nenhuma movimentação bancária é realizada.
        </p>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" /> Voltar à apresentação
        </Link>
      </section>
    </main>
  );
}
