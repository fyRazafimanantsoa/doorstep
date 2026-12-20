import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/queries";
import { Wordmark } from "@/components/Logo";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; mode?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect("/app");
  const { error, mode } = await searchParams;
  const initialError = error === "link" ? "That link did not work. It may have expired or been used. Send a new one." : undefined;
  const initialMode = mode === "signup" || mode === "forgot" || mode === "link" ? mode : "signin";
  return (
    <main className="flex min-h-screen flex-col">
      <header className="px-6 py-6 sm:px-10"><Wordmark /></header>
      <section className="flex flex-1 items-center justify-center px-6 pb-24 pt-8">
        <div className="w-full max-w-[420px]">
          <div className="mb-8">
            <h1 className="font-display text-[32px] font-semibold leading-tight tracking-tight text-ink sm:text-[36px]">Sign in to Doorstep</h1>
            <p className="mt-3 text-[16px] leading-relaxed text-ink/64">Use your email and password. New here? Create an account.</p>
          </div>
          <div className="card p-6 sm:p-8"><LoginForm initialError={initialError} initialMode={initialMode} /></div>
          <p className="mt-6 text-center text-sm text-ink/46">Need help? <a href="mailto:ntsoafirst@gmail.com" className="font-medium text-ink/70 underline decoration-ink/25 underline-offset-4 hover:text-ink">Email support</a></p>
        </div>
      </section>
    </main>
  );
}
