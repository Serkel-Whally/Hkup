"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, FormEvent } from "react";
import { completePasswordReset } from "@/app/lib/auth";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const resetToken = new URLSearchParams(window.location.search).get("token") || "";
    setToken(resetToken);
    if (resetToken) window.history.replaceState({}, "", "/reset-password");
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!token) {
      setError("This reset link is missing its token. Request a new link.");
      return;
    }
    if (password.length < 10 || password.length > 128) {
      setError("Choose a password between 10 and 128 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const result = await completePasswordReset(token, password);
      setMessage(result.message);
      setCompleted(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reset your password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-8 text-center">
          <Image src="/cellulite.png" alt="CelluLite Data" width={180} height={60} className="mx-auto mb-4 h-12 w-auto object-contain" priority />
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-sky-600">Account security</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">Create a new password</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Choose a strong password you haven’t used on this account before.</p>
        </div>
        {completed ? (
          <div className="space-y-5"><p role="status" className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">{message}</p><Link href="/login" className="block w-full rounded-xl bg-sky-600 px-4 py-3 text-center text-sm font-bold text-white hover:bg-sky-700">Continue to login</Link></div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div><label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-slate-700">New password</label><div className="flex gap-2"><input id="new-password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={10} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 10 characters" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="rounded-xl border border-slate-200 px-3 text-xs font-bold text-sky-700">{showPassword ? "Hide" : "Show"}</button></div></div>
            <div><label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-slate-700">Confirm new password</label><input id="confirm-password" type={showPassword ? "text" : "password"} autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" /></div>
            {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
            <button type="submit" disabled={loading || !token} className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Updating password..." : "Reset password"}</button>
          </form>
        )}
        <p className="mt-6 text-center text-sm text-slate-600"><Link href="/forgot-password" className="font-semibold text-sky-700 hover:text-sky-800">Request another reset link</Link></p>
      </section>
    </main>
  );
}
