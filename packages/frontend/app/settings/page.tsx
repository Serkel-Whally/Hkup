"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "@/app/providers";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { authHeaders, getAuthSession, saveAuthSession } from "@/app/lib/auth";
import {
  ArrowLeft, Check, ChevronRight, CircleHelp, FileText,
  LockKeyhole, Monitor, Moon, Palette, ShieldCheck, Sun, UserRound, Mail,
} from "lucide-react";

const themeOptions = [
  { value: "light", label: "Light", description: "A bright, clear appearance.", icon: Sun },
  { value: "dark", label: "Dark", description: "A darker interface for low-light use.", icon: Moon },
  { value: "system", label: "System", description: "Match your device setting automatically.", icon: Monitor },
] as const;

type AccountUser = { name: string; email: string; phone: string };

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<AccountUser>({ name: "Customer", email: "", phone: "" });
  const [draft, setDraft] = useState({ name: "Customer", phone: "" });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    const session = getAuthSession();
    if (session?.user) {
      const current = {
        name: session.user.name || "Customer",
        email: session.user.email || "",
        phone: session.user.phone || "",
      };
      setUser(current);
      setDraft({ name: current.name, phone: current.phone });
    }
  }, []);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const apiUrl = "/backend";
      const response = await fetch(apiUrl + "/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(draft),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.user) throw new Error(data.error || "Unable to save your details.");
      const updated = {
        name: data.user.name || "Customer",
        email: data.user.email || user.email,
        phone: data.user.phone || "",
      };
      setUser(updated);
      const session = getAuthSession();
      if (session) saveAuthSession({ ...session, user: { ...session.user, ...updated } });
      setDraft({ name: updated.name, phone: updated.phone });
      setFeedback({ type: "success", message: "Your account information has been updated." });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : "Unable to save your details." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell active="/settings">
      <div className="mx-auto max-w-5xl space-y-7 pb-8">
        <div>
          <button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/profile"); }} className="inline-flex items-center gap-2 text-sm font-bold text-sky-700 transition hover:text-sky-900"><ArrowLeft size={16} /> Go back</button>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[.16em] text-sky-600">Personalise your experience</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Manage how CelluLite Data looks and find the tools for your account.</p>
        </div>

        <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700"><Palette size={19} /></span>
            <div><h2 className="font-extrabold text-slate-900">Appearance</h2><p className="mt-1 text-xs leading-5 text-slate-500">Choose Light, Dark, or match your device. Your choice is saved on this device.</p></div>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-6">
            {themeOptions.map(({ value, label, description, icon: Icon }) => {
              const selected = theme === value;
              return (
                <button key={value} type="button" onClick={() => setTheme(value)} aria-pressed={selected}
                  className={`relative flex min-h-36 flex-col items-start rounded-2xl border p-4 text-left transition ${selected ? "border-sky-500 bg-sky-50/70 ring-2 ring-sky-100" : "border-slate-200 bg-white hover:border-sky-200 hover:bg-slate-50"}`}>
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${selected ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"}`}><Icon size={19} /></span>
                  <span className="mt-4 flex w-full items-center justify-between text-sm font-extrabold text-slate-900">{label}{selected ? <Check size={17} className="text-sky-700" /> : null}</span>
                  <span className="mt-1 text-xs leading-5 text-slate-500">{description}</span>
                </button>
              );
            })}
          </div>
          <p className="px-5 pb-5 text-xs text-slate-400 sm:px-6">Current appearance: <span className="font-bold capitalize text-slate-600">{theme}</span></p>
        </section>

        <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="rounded-xl bg-sky-50 p-2.5 text-sky-700"><UserRound size={19} /></span>
            <div><h2 className="font-extrabold text-slate-900">Account</h2><p className="mt-1 text-xs text-slate-500">Update your name and Ghana phone number.</p></div>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <UserRound size={18} className="text-slate-500" />
              <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Current account</p><p className="mt-1 truncate text-sm font-bold text-slate-800">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email || "No email address"}</p></div>
            </div>
            {feedback ? <p role="status" className={"rounded-xl p-3 text-xs " + (feedback.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>{feedback.message}</p> : null}
            <form onSubmit={saveProfile} className="space-y-4">
              <div><label htmlFor="settings-account-name" className="mb-1.5 block text-xs font-bold text-slate-600">Full name</label><input id="settings-account-name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} maxLength={100} required autoComplete="name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" /></div>
              <div><label htmlFor="settings-account-phone" className="mb-1.5 block text-xs font-bold text-slate-600">Ghana phone number</label><input id="settings-account-phone" type="tel" value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} autoComplete="tel" placeholder="0241234567" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" /><p className="mt-1.5 text-[11px] text-slate-500">Use a Ghana number, or leave it blank.</p></div>
              <div><label className="mb-1.5 block text-xs font-bold text-slate-600">Email address</label><div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-sm text-slate-500"><Mail size={15} /> <span className="min-w-0 flex-1 truncate">{user.email || "Not provided"}</span><span className="text-[10px]">(read-only)</span></div></div>
              <button type="submit" disabled={saving} className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">{saving ? "Saving..." : "Save account changes"}</button>
            </form>
          </div>
        </section>

        <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><ShieldCheck size={19} /></span>
            <div><h2 className="font-extrabold text-slate-900">Security & privacy</h2><p className="mt-1 text-xs text-slate-500">Helpful guidance for keeping your account safe.</p></div>
          </div>
          <div className="space-y-1 p-3 sm:p-4">
            <div className="flex items-start gap-3 rounded-xl p-3"><LockKeyhole size={18} className="mt-0.5 text-slate-500" /><div><p className="text-sm font-bold text-slate-800">Keep your sign-in details safe</p><p className="mt-1 text-xs leading-5 text-slate-500">Never share your password, one-time passcode or mobile-money PIN. CelluLite Data will not ask you to disclose your PIN.</p></div></div>
            <SettingsLink href="/privacy" icon={<ShieldCheck size={18} />} title="Privacy information" description="Read how the service handles your information" />
            <SettingsLink href="/terms" icon={<FileText size={18} />} title="Terms of service" description="Review the terms for using CelluLite Data" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700"><CircleHelp size={19} /></span>
            <div><h2 className="font-extrabold text-slate-900">Support</h2><p className="mt-1 text-xs text-slate-500">Need assistance with an order or your account?</p></div>
          </div>
          <div className="p-3 sm:p-4"><SettingsLink href="/support" icon={<CircleHelp size={18} />} title="Help centre" description="Get help with orders, payments and your account" /></div>
        </section>

        <p className="px-1 text-center text-xs text-slate-400">Your name and Ghana phone number can be edited here. Email address changes and password reset are not yet available.</p>
      </div>
    </DashboardShell>
  );
}

function SettingsLink({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-slate-50">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-sky-700">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span></span>
      <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-700" />
    </Link>
  );
}
