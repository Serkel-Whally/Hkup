"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { useTheme } from "@/app/providers";
import { authHeaders, getAuthSession, saveAuthSession } from "@/app/lib/auth";
import {
  ArrowUpRight, Check, ChevronRight, CircleHelp, CreditCard, KeyRound,
  LockKeyhole, Mail, Moon, Palette, ShieldCheck, Sun, UserRound, Wallet,
} from "lucide-react";

type AccountUser = { name: string; email: string; phone: string };

const menuItems = [
  { title: "Account", description: "Personal information, email address and phone number", icon: UserRound, tone: "blue", action: "account" },
  { title: "Security", description: "Password and ways to keep your account safe", icon: KeyRound, tone: "violet", href: "/forgot-password" },
  { title: "Privacy", description: "How your personal information is handled", icon: LockKeyhole, tone: "slate", href: "/privacy" },
  { title: "Transactions", description: "Your data purchases and payment history", icon: CreditCard, tone: "green", href: "/transactions" },
  { title: "Wallet", description: "Balance, funding and wallet activity", icon: Wallet, tone: "amber", href: "/wallet" },
  { title: "Appearance", description: "Choose light or dark mode", icon: Palette, tone: "pink", action: "appearance" },
  { title: "Help & support", description: "Get help with orders, payments or your account", icon: CircleHelp, tone: "cyan", href: "/support" },
];

export default function ProfilePage() {
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<AccountUser>({ name: "Customer", email: "", phone: "" });
  const [draft, setDraft] = useState({ name: "Customer", phone: "" });
  const [expanded, setExpanded] = useState<"account" | "appearance" | null>(null);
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

  const initials = user.name.trim().split(/\\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "C";

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch("/backend/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        credentials: "include",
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
    <DashboardShell active="/profile">
      <div className="relative -mx-4 -mt-6 min-h-[calc(100vh-5rem)] overflow-hidden bg-[#0b1012] px-4 pb-28 pt-8 text-white md:-mx-6 md:-mt-8 md:px-8 md:pt-10 lg:-mx-8 lg:px-10 xl:-mx-10 xl:px-12 2xl:-mx-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-[0.16]" style={{ backgroundImage: "radial-gradient(circle at 12% 22%, #64748b 1px, transparent 1.5px), radial-gradient(circle at 76% 30%, #64748b 1px, transparent 1.5px)", backgroundSize: "34px 34px, 47px 47px" }} />
        <div className="relative mx-auto max-w-3xl">
          <header className="flex items-center justify-between">
            <Link href="/dashboard" aria-label="Back to dashboard" className="grid h-11 w-11 place-items-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"><span className="text-3xl leading-none">‹</span></Link>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-slate-500">Your account</p>
            <Link href="/support" aria-label="Get help" className="grid h-11 w-11 place-items-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"><CircleHelp size={21} /></Link>
          </header>

          <section className="flex flex-col items-center pb-9 pt-7 text-center">
            <div className="relative">
              <div className="grid h-32 w-32 place-items-center rounded-full border-[5px] border-white/10 bg-gradient-to-br from-sky-500 via-cyan-600 to-indigo-700 text-4xl font-bold shadow-[0_18px_55px_rgba(14,165,233,.18)] sm:h-36 sm:w-36">{initials}</div>
              <span className="absolute bottom-1 right-1 h-5 w-5 rounded-full border-[3px] border-[#0b1012] bg-emerald-400" title="Account active" />
            </div>
            <div className="mt-6 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-[#1c2528] px-5 py-2.5 text-sm text-slate-300 shadow-lg">
              <span className="truncate">Welcome back. Manage your account.</span>
            </div>
            <h1 className="mt-4 max-w-full truncate text-3xl font-semibold tracking-tight text-white sm:text-4xl">{user.name}</h1>
            <p className="mt-2 max-w-full truncate text-sm text-slate-500">{user.email || "Add an email address to your account"}</p>
          </section>

          <section aria-label="Account settings" className="overflow-hidden rounded-[26px] border border-white/[0.07] bg-[#11181b]/90 shadow-2xl shadow-black/20">
            {menuItems.map((item, index) => {
              const Icon = item.icon;
              const isExpanded = item.action === expanded;
              const iconTone: Record<string, string> = {
                blue: "text-sky-300", violet: "text-violet-300", slate: "text-slate-300",
                green: "text-emerald-300", amber: "text-amber-300", pink: "text-pink-300", cyan: "text-cyan-300",
              };
              const rowClass = "group flex min-h-[86px] w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-white/[0.045] sm:px-7";
              const content = (
                <>
                  <span className={"grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[0.055] " + iconTone[item.tone]}><Icon size={21} strokeWidth={1.8} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-medium tracking-wide text-slate-100">{item.title}</span>
                    <span className="mt-1 block text-sm leading-5 text-slate-500">{item.description}</span>
                  </span>
                  {item.action ? <ChevronRight size={19} className={"shrink-0 text-slate-600 transition-transform " + (isExpanded ? "rotate-90" : "group-hover:translate-x-0.5")} /> : <ArrowUpRight size={17} className="shrink-0 text-slate-600 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-300" />}
                </>
              );
              return (
                <div key={item.title}>
                  {item.href ? <Link href={item.href} className={rowClass}>{content}</Link> : <button type="button" onClick={() => { setExpanded(isExpanded ? null : item.action as "account" | "appearance"); setFeedback(null); }} aria-expanded={isExpanded} className={rowClass}>{content}</button>}
                  {index < menuItems.length - 1 ? <div className="mx-5 border-b border-white/[0.055] sm:mx-7" /> : null}
                  {isExpanded && item.action === "account" ? (
                    <div className="space-y-4 border-t border-white/[0.06] bg-black/20 px-5 py-5 sm:px-7">
                      {feedback ? <p role="status" className={"rounded-xl px-3 py-2.5 text-sm " + (feedback.type === "success" ? "bg-emerald-400/10 text-emerald-300" : "bg-rose-400/10 text-rose-300")}>{feedback.message}</p> : null}
                      <form onSubmit={saveProfile} className="space-y-4">
                        <div><label htmlFor="profile-name" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">Full name</label><input id="profile-name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} maxLength={100} required autoComplete="name" className="w-full rounded-xl border border-white/10 bg-[#0b1012] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-sky-500" /></div>
                        <div><label htmlFor="profile-phone" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">Phone number</label><input id="profile-phone" type="tel" value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} autoComplete="tel" placeholder="0241234567" className="w-full rounded-xl border border-white/10 bg-[#0b1012] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-sky-500" /></div>
                        <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-4 py-3"><Mail size={17} className="shrink-0 text-slate-500" /><span className="min-w-0 flex-1 truncate text-sm text-slate-300">{user.email || "No email address added"}</span><span className="text-[10px] uppercase tracking-wider text-slate-600">Email</span></div>
                        <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50">{saving ? "Saving..." : "Save changes"}{!saving ? <Check size={16} /> : null}</button>
                      </form>
                    </div>
                  ) : null}
                  {isExpanded && item.action === "appearance" ? (
                    <div className="flex flex-wrap gap-3 border-t border-white/[0.06] bg-black/20 px-5 py-5 sm:px-7">
                      <button type="button" onClick={() => setTheme("light")} aria-pressed={theme === "light"} className={"inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm " + (theme === "light" ? "border-sky-500 bg-sky-500/10 text-sky-200" : "border-white/10 text-slate-300 hover:bg-white/5")}><Sun size={17} /> Light {theme === "light" ? <Check size={15} /> : null}</button>
                      <button type="button" onClick={() => setTheme("dark")} aria-pressed={theme === "dark"} className={"inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm " + (theme === "dark" ? "border-sky-500 bg-sky-500/10 text-sky-200" : "border-white/10 text-slate-300 hover:bg-white/5")}><Moon size={17} /> Dark {theme === "dark" ? <Check size={15} /> : null}</button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>

          <div className="mt-7 flex flex-col items-center gap-3 text-center">
            <Link href="/terms" className="text-xs text-slate-600 transition hover:text-slate-300">Terms of service</Link>
            <p className="text-[11px] tracking-wide text-slate-700">Your account. Your control.</p>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
