"use client";
import { createAuthClient } from "better-auth/react";
import { useState, type FormEvent } from "react";
import Chat from "./chat";

const client = createAuthClient();
const field = "w-full rounded-lg border border-slate-300 bg-transparent p-3 dark:border-slate-700";

export default function Home() {
  const { data, isPending } = client.useSession();
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (isPending) return <p className="p-8">Loading…</p>;
  if (data) return <Chat me={data.user} logout={() => client.signOut()} />;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    setBusy(true);
    const res = signup
      ? await client.signUp.email({ email, password, name: String(f.get("name")) })
      : await client.signIn.email({ email, password });
    setError(res.error?.message ?? "");
    setBusy(false);
  }

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-3">
        <h1 className="text-3xl font-bold text-teal-600">        npm run dev</h1>
        {signup && <input name="name" required maxLength={40} placeholder="Name" className={field} />}
        <input name="email" type="email" required placeholder="Email" className={field} />
        <input name="password" type="password" required minLength={8} placeholder="Password" className={field} />
        {error && <p role="alert" className="text-red-500">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-teal-600 p-3 text-white disabled:opacity-50">
          {signup ? "Create account" : "Log in"}
        </button>
        <button type="button" onClick={() => { setSignup(!signup); setError(""); }} className="underline">
          {signup ? "I already have an account" : "Create a new account"}
        </button>
      </form>
    </main>
  );
}
