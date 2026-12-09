"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { requestPasswordReset } from "@/app/lib/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);
    try {
      const result = await requestPasswordReset(email.trim());
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to request a reset link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-8 text-center">
          <Image src="/cellulite.png" alt="CelluLite Data" width={180} height={60} className="mx-auto mb-4 h-12 w-auto object-contain" priority />
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-sky-600">Account recovery</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">Forgot password?</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Enter the email address connected to your CelluLite Data account. If recovery is configured, we’ll send you a secure reset link.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div><label htmlFor="recovery-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label><input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" /></div>
          {message ? <p role="status" className="rounded-xl border border-sky-100 bg-sky-50 p-3 text-sm leading-5 text-sky-800">{message}</p> : null}
          {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Sending request..." : "Send reset link"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600"><Link href="/login" className="font-semibold text-sky-700 hover:text-sky-800">Back to login</Link></p>
      </section>
    </main>
  );
}
