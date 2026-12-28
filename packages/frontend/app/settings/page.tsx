"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { useTheme } from "@/app/providers";
import { authHeaders, getAuthSession, logout as logoutSession, saveAuthSession } from "@/app/lib/auth";
import {
  ArrowLeft, Bell, Check, ChevronRight, CircleHelp, FileText, LockKeyhole, LogOut,
  Mail, Moon, Palette, ShieldCheck, Sun, UserRound,
} from "lucide-react";

type AccountUser = { name: string; email: string; phone: string };

const appearanceOptions = [
  { value: "light" as const, title: "Light", description: "Bright and easy to read.", icon: Sun },
  { value: "dark" as const, title: "Dark", description: "Easy on the eyes in low light.", icon: Moon },
];

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<AccountUser>({ name: "Customer", email: "", phone: "" });
  const [draft, setDraft] = useState({ name: "Customer", phone: "" });
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);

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

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/backend/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(draft),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.user) throw new Error(data.error || "Unable to update your information.");
      const updated = {
        name: data.user.name || "Customer",
        email: data.user.email || user.email,
        phone: data.user.phone || "",
      };
      setUser(updated);
      setDraft({ name: updated.name, phone: updated.phone });
      const session = getAuthSession();
      if (session) saveAuthSession({ ...session, user: { ...session.user, ...updated } });
      setMessage({ kind: "success", text: "Your personal information has been updated." });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Unable to update your information." });
    } finally {
      setSaving(false);
    }
  }

  const currentAppearance = theme === "dark" ? "Dark" : "Light";

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    await logoutSession();
    router.replace("/login");
  }

  return (
    <DashboardShell active="/settings">
      <main className="mx-auto max-w-4xl space-y-7 pb-12 sm:space-y-8">
        <header className="pt-2">
          <button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/profile"); }} className="mb-8 inline-flex items-center gap-3 text-base font-semibold text-slate-600 transition hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-300">
            <ArrowLeft size={22} /> Back
          </button>
          <p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-700 dark:text-cyan-300">Make it yours</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl">Settings</h1>
          <p className="mt-3 text-lg leading-7 text-slate-500 dark:text-slate-400">Manage your account, appearance and privacy.</p>
        </header>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<Palette size={25} />} title="Appearance" description="Choose the look that feels right for you." />
          <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800 sm:p-5">
            {appearanceOptions.map(({ value, title, description, icon: Icon }) => {
              const selected = theme === value;
              return (
                <button key={value} type="button" aria-pressed={selected} onClick={() => setTheme(value)}
                  className={`flex min-h-[84px] w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition sm:px-5 ${selected ? "border-cyan-500 bg-sky-50/80 dark:border-cyan-400 dark:bg-cyan-950/25" : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-[#0d1419] dark:hover:border-slate-600"}`}>
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${selected ? "bg-sky-600 text-white dark:bg-cyan-400 dark:text-slate-950" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}><Icon size={23} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-xl font-semibold text-slate-900 dark:text-white">{title}</span><span className="mt-2 block text-base text-slate-500 dark:text-slate-400">{description}</span></span>
                  {selected && <Check size={25} className="shrink-0 text-cyan-700 dark:text-cyan-300" />}
                </button>
              );
            })}
            <p className="px-1 pt-2 text-sm text-slate-400">Current appearance: <span className="font-semibold text-slate-600 dark:text-slate-200">{currentAppearance}</span></p>
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<UserRound size={25} />} title="Personal information" description="Keep your contact details up to date." />
          <form onSubmit={save} className="space-y-6 border-t border-slate-100 p-4 dark:border-slate-800 sm:p-6">
            <div className="flex items-center gap-4 rounded-[22px] bg-slate-50 p-4 dark:bg-slate-900/70 sm:p-5">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-cyan-300"><UserRound size={29} /></span>
              <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Signed-in account</p><p className="mt-2 truncate text-xl font-semibold text-slate-900 dark:text-white">{user.name}</p><p className="mt-1 truncate text-base text-slate-500 dark:text-slate-400">{user.email}</p></div>
            </div>

            {message && <p role="status" className={`rounded-xl p-3 text-sm ${message.kind === "success" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"}`}>{message.text}</p>}

            <div>
              <label htmlFor="settings-full-name" className="mb-3 block text-base font-semibold text-slate-700 dark:text-slate-200">Full name</label>
              <input id="settings-full-name" required maxLength={100} autoComplete="name" value={draft.name} onChange={(event) => setDraft((value) => ({ ...value, name: event.target.value }))}
                className="min-h-[68px] w-full rounded-[20px] border border-slate-200 bg-slate-50 px-5 text-lg text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-cyan-950" />
            </div>
            <div>
              <label htmlFor="settings-phone" className="mb-3 block text-base font-semibold text-slate-700 dark:text-slate-200">Ghana phone number</label>
              <input id="settings-phone" type="tel" autoComplete="tel" placeholder="0241234567" value={draft.phone} onChange={(event) => setDraft((value) => ({ ...value, phone: event.target.value }))}
                className="min-h-[68px] w-full rounded-[20px] border border-slate-200 bg-slate-50 px-5 text-lg text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-cyan-950" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Use a Ghana number, or leave it blank.</p>
            </div>
            <div>
              <label className="mb-3 block text-base font-semibold text-slate-700 dark:text-slate-200">Email address</label>
              <div className="flex min-h-[68px] items-center gap-3 rounded-[20px] border border-slate-200 bg-slate-50 px-5 text-base text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                <Mail size={22} className="shrink-0" /><span className="min-w-0 flex-1 truncate">{user.email || "No email address"}</span><span className="shrink-0 text-sm">(read-only)</span>
              </div>
            </div>
            <button type="submit" disabled={saving} className="min-h-[68px] w-full rounded-full bg-slate-950 px-6 text-lg font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400">
              {saving ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>

        <section id="security" className="scroll-mt-24 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<ShieldCheck size={25} />} title="Security" description="Information to help keep your account safe." />
          <div className="border-t border-slate-100 p-4 dark:border-slate-800 sm:p-5">
            <div className="flex gap-4 px-1 py-4 sm:px-2">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><LockKeyhole size={25} /></span>
              <div><h3 className="text-lg font-semibold text-slate-900 dark:text-white">Protect your sign-in details</h3><p className="mt-2 text-base leading-7 text-slate-500 dark:text-slate-400">Never share your password, one-time passcode or mobile-money PIN. CelluLite Data will not ask you to disclose your PIN.</p></div>
            </div>
 
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<Bell size={25} />} title="Notifications" description="Keep up with your account activity." />
          <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">
            <SettingsLink href="/notifications" icon={<Bell size={22} />} title="Payment & transaction alerts" description="View updates about orders and account activity" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<FileText size={25} />} title="Legal" description="Review the policies that apply to your account." />
          <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">
            <SettingsLink href="/privacy" icon={<ShieldCheck size={22} />} title="Privacy information" description="How the service handles your information" />
            <SettingsLink href="/terms" icon={<FileText size={22} />} title="Terms of service" description="The terms for using CelluLite Data" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<CircleHelp size={25} />} title="Support" description="We're here when you need a hand." />
          <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">
            <SettingsLink href="/support" icon={<CircleHelp size={22} />} title="Help centre" description="Get help with orders, payments and your account" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-rose-200 bg-white shadow-sm dark:border-rose-900/60 dark:bg-[#0b1014]">
          <div className="flex items-center gap-4 px-5 py-5 sm:px-7">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"><LogOut size={22} /></span>
            <div className="min-w-0 flex-1"><h2 className="text-lg font-semibold text-slate-900 dark:text-white">Account actions</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign out of CelluLite Data on this device.</p></div>
            <button type="button" onClick={signOut} disabled={signingOut} className="min-h-11 rounded-full border border-rose-200 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40">{signingOut ? "Signing out…" : "Sign out"}</button>
          </div>
        </section>

        <p className="px-2 text-sm leading-6 text-slate-400">Your name and Ghana phone number can be edited here. Your email address is displayed for reference and cannot currently be changed.</p>
      </main>
    </DashboardShell>
  );
}

function SectionHeading({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-center gap-4 px-5 py-6 sm:px-7 sm:py-7">
      <span className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span>
      <div className="min-w-0"><h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{title}</h2><p className="mt-2 text-base leading-6 text-slate-500 dark:text-slate-400">{description}</p></div>
    </div>
  );
}

function SettingsLink({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <Link href={href} className="group flex min-h-[94px] items-center gap-4 border-t border-slate-100 px-1 py-4 transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-white/[.035] sm:px-2">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-lg font-semibold text-slate-900 dark:text-white">{title}</span><span className="mt-2 block text-base text-slate-500 dark:text-slate-400">{description}</span></span>
      <ChevronRight size={23} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
    </Link>
  );
}
