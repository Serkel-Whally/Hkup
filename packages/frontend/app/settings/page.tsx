"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "@/app/providers";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { authHeaders, getAuthSession, saveAuthSession } from "@/app/lib/auth";
import {
  ArrowLeft, Check, ChevronRight, CircleHelp, FileText, LockKeyhole,
  Moon, Palette, ShieldCheck, Sun, UserRound, Mail,
} from "lucide-react";

const themeOptions = [
  { value: "light", label: "Light", description: "Bright and easy to read.", icon: Sun },
  { value: "dark", label: "Dark", description: "Easy on the eyes in low light.", icon: Moon },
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
      const response = await fetch("/backend/api/auth/profile", {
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
      <div className="mx-auto max-w-4xl space-y-7 pb-10">
        <header>
          <button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/profile"); }} className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-full text-sm font-semibold text-slate-600 transition hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-300">
            <ArrowLeft size={17} /> Back
          </button>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Make it yours</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">Settings</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage your account, appearance and privacy.</p>
        </header>

        <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1319]">
          <SectionHeader icon={<Palette size={19} />} title="Appearance" description="Choose the look that feels right for you." />
          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
            {themeOptions.map(({ value, label, description, icon: Icon }) => {
              const selected = theme === value;
              return (
                <button key={value} type="button" onClick={() => setTheme(value)} aria-pressed={selected}
                  className={`flex min-h-[76px] items-center gap-3 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${selected ? "border-sky-500 bg-sky-50/80 ring-1 ring-sky-200 dark:border-sky-400 dark:bg-sky-400/10 dark:ring-sky-400/30" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:bg-slate-800"}`}>
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${selected ? "bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}><Icon size={20} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-900 dark:text-white">{label}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span>
                  {selected ? <Check size={18} className="shrink-0 text-sky-700 dark:text-sky-300" /> : null}
                </button>
              );
            })}
          </div>
          <p className="px-5 pb-4 text-xs text-slate-400 dark:text-slate-500">Current appearance: <span className="font-semibold capitalize text-slate-600 dark:text-slate-300">{theme}</span></p>
        </section>

        <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1319]">
          <SectionHeader icon={<UserRound size={19} />} title="Personal information" description="Keep your contact details up to date." />
          <div className="p-4 sm:p-5">
            <div className="mb-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><UserRound size={20} /></span>
              <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">Signed-in account</p><p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">{user.name}</p><p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email || "No email address"}</p></div>
            </div>
            {feedback ? <p role="status" className={"mb-4 rounded-xl p-3 text-xs " + (feedback.type === "success" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300")}>{feedback.message}</p> : null}
            <form onSubmit={saveProfile} className="space-y-4">
              <div><label htmlFor="settings-account-name" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Full name</label><input id="settings-account-name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} maxLength={100} required autoComplete="name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-400/10" /></div>
              <div><label htmlFor="settings-account-phone" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Ghana phone number</label><input id="settings-account-phone" type="tel" value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} autoComplete="tel" placeholder="0241234567" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950 dark:focus:ring-sky-400/10" /><p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">Use a Ghana number, or leave it blank.</p></div>
              <div><label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Email address</label><div className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"><Mail size={16} /> <span className="min-w-0 flex-1 truncate">{user.email || "Not provided"}</span><span className="text-[10px]">(read-only)</span></div></div>
              <button type="submit" disabled={saving} className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 sm:w-auto">{saving ? "Saving..." : "Save changes"}</button>
            </form>
          </div>
        </section>

        <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1319]">
          <SectionHeader icon={<ShieldCheck size={19} />} title="Security & privacy" description="Information to help keep your account safe." />
          <div className="p-2 sm:p-3">
            <div className="flex items-start gap-3 rounded-xl p-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><LockKeyhole size={18} /></span>
              <div><p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Protect your sign-in details</p><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Never share your password, one-time passcode or mobile-money PIN. CelluLite Data will not ask you to disclose your PIN.</p></div>
            </div>
            <SettingsLink href="/privacy" icon={<ShieldCheck size={18} />} title="Privacy information" description="How the service handles your information" />
            <SettingsLink href="/terms" icon={<FileText size={18} />} title="Terms of service" description="The terms for using CelluLite Data" last />
          </div>
        </section>

        <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1319]">
          <SectionHeader icon={<CircleHelp size={19} />} title="Support" description="We're here when you need a hand." />
          <div className="p-2 sm:p-3"><SettingsLink href="/support" icon={<CircleHelp size={18} />} title="Help centre" description="Get help with orders, payments and your account" last /></div>
        </section>

        <p className="px-2 text-center text-xs leading-5 text-slate-400 dark:text-slate-500">Your name and Ghana phone number can be edited here. Email address changes and password reset are not yet available.</p>
      </div>
    </DashboardShell>
  );
}

function SectionHeader({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span>
      <div><h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p></div>
    </div>
  );
}

function SettingsLink({ href, icon, title, description, last = false }: { href: string; icon: React.ReactNode; title: string; description: string; last?: boolean }) {
  return (
    <Link href={href} className={`group flex min-h-[68px] items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${last ? "" : "border-b border-slate-100 dark:border-slate-800"}`}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-sky-400/10 dark:group-hover:text-sky-300">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span>
      <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-600" />
    </Link>
  );
}
