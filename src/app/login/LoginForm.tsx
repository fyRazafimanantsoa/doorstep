"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "@/components/icons";

type Mode = "signin" | "signup" | "link" | "forgot";
type Done = "signup" | "link" | "forgot" | null;

export default function LoginForm({ initialError, initialMode = "signin" }: { initialError?: string; initialMode?: Mode }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [done, setDone] = useState<Done>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const supabase = createClient();
    const { error: e2 } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (e2) { setError(e2.message); return; }
    router.replace("/app"); router.refresh();
  }

  async function handleSignUp(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const supabase = createClient();
    const { data, error: e2 } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/app` } });
    setBusy(false);
    if (e2) { setError(e2.message); return; }
    if (data.session) { router.replace("/app"); router.refresh(); return; }
    setDone("signup");
  }

  if (done === "signup") return <p>Check your email to confirm your account.</p>;

  return (
    <div className="space-y-5">
      <div className="tabs">
        <button type="button" className={`tab${mode === "signin" ? " active" : ""}`} onClick={() => setMode("signin")}>Sign in</button>
        <button type="button" className={`tab${mode === "signup" ? " active" : ""}`} onClick={() => setMode("signup")}>Create account</button>
      </div>
      {mode === "signin" ? (
        <form onSubmit={handleSignIn} className="space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.com" className="input" disabled={busy} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" className="input" disabled={busy} />
          {error ? <p role="alert" className="t-13 text-red-ink">{error}</p> : null}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
        </form>
      ) : (
        <form onSubmit={handleSignUp} className="space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.com" className="input" disabled={busy} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className="input" disabled={busy} />
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm password" className="input" disabled={busy} />
          {error ? <p role="alert" className="t-13 text-red-ink">{error}</p> : null}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? "Creating account…" : "Create account"}</button>
        </form>
      )}
    </div>
  );
}
