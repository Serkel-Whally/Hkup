"use client";

import { useEffect, useState } from "react";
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
      <div className="mx-auto max-w-5xl space-y-8 pb-10">
        <header>
          <button type="button" onClick={() => router.push("/profile")} className="inline-flex items-center gap-2 text-base font-semibold text-slate-600 transition hover:text-slate-900">
            <ArrowLeft size={21} /> Back
          </button>
          <p className="mt-16 text-sm font-extrabold uppercase tracking-[.22em] text-sky-600">Make it yours</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">Settings</h1>
          <p className="mt-4 text-base text-slate-500 sm:text-lg">Manage your account, appearance and privacy.</p>
        </header>

        <section className="overflow-hidden rounded-[44px] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,.03)]">
          <SectionHeading icon={<Palette size={25} />} title="Appearance" description="Choose the look that feels right for you." />
          <div className="space-y-4 px-5 py-5 sm:px-8 sm:py-7">
            {themeOptions.map(({ value, label, description, icon: Icon }) => {
              const selected = theme === value;
              return (
                <button key={value} type="button" onClick={() => setTheme(value)} aria-pressed={selected}
                  className={`flex min-h-[126px] w-full items-center gap-5 rounded-[34px] border-2 px-5 py-5 text-left transition sm:px-8 ${selected ? "border-sky-500 bg-sky-50/70 shadow-[0_0_0_2px_rgba(14,165,233,.08)]" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                  <span className={`grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full ${selected ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"}`}><Icon size={31} strokeWidth={1.9} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl font-extrabold text-slate-900 sm:text-2xl">{label}</span>
                    <span className="mt-2 block text-base text-slate-500 sm:text-lg">{description}</span>
                  </span>
                  {selected ? <Check size={29} className="shrink-0 text-sky-700" strokeWidth={2.5} /> : null}
                </button>
              );
            })}
            <p className="px-2 pt-2 text-base text-slate-400">Current appearance: <span className="font-bold capitalize text-slate-700">{theme}</span></p>
          </div>
        </section>

        <section className="overflow-hidden rounded-[44px] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,.03)]">
          <SectionHeading icon={<UserRound size={25} />} title="Personal information" description="Keep your contact details up to date." />
          <div className="p-5 sm:p-8">
            <div className="mb-8 flex items-center gap-5 rounded-[28px] bg-slate-50/80 px-5 py-6 sm:px-8">
              <span className="grid h-[90px] w-[90px] shrink-0 place-items-center rounded-full bg-sky-100 text-sky-700"><UserRound size={43} strokeWidth={1.8} /></span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-[.18em] text-slate-400 sm:text-sm">Signed-in account</p>
                <p className="mt-2 truncate text-xl font-extrabold text-slate-900 sm:text-2xl">{user.name}</p>
                <p className="mt-1 truncate text-base text-slate-500 sm:text-lg">{user.email || "No email address"}</p>
              </div>
            </div>

            {feedback ? <p role="status" className={`mb-5 rounded-2xl p-4 text-sm ${feedback.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{feedback.message}</p> : null}

            <form onSubmit={saveProfile} className="space-y-7">
              <div>
                <label htmlFor="settings-account-name" className="mb-3 block text-lg font-bold text-slate-700">Full name</label>
                <input id="settings-account-name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} maxLength={100} required autoComplete="name"
                  className="h-[82px] w-full rounded-[27px] border border-slate-200 bg-slate-50/70 px-6 text-xl text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" />
              </div>
              <div>
                <label htmlFor="settings-account-phone" className="mb-3 block text-lg font-bold text-slate-700">Ghana phone number</label>
                <input id="settings-account-phone" type="tel" value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} autoComplete="tel" placeholder="0241234567"
                  className="h-[82px] w-full rounded-[27px] border border-slate-200 bg-slate-50/70 px-6 text-xl text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" />
                <p className="mt-3 text-base text-slate-500">Use a Ghana number, or leave it blank.</p>
              </div>
              <div>
                <label className="mb-3 block text-lg font-bold text-slate-700">Email address</label>
                <div className="flex min-h-[82px] items-center gap-4 rounded-[27px] border border-slate-200 bg-slate-50/70 px-6 text-lg text-slate-500">
                  <Mail size={25} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{user.email || "Not provided"}</span>
                  <span className="shrink-0 text-sm">(read-only)</span>
                </div>
              </div>
              <button type="submit" disabled={saving} className="min-h-[82px] w-full rounded-full bg-[#050819] px-8 text-xl font-extrabold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? "Saving..." : "Save changes"}
              </button>
            </form>
          </div>
        </section>

        <section className="overflow-hidden rounded-[44px] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,.03)]">
          <SectionHeading icon={<ShieldCheck size={25} />} title="Security & privacy" description="Information to help keep your account safe." />
          <div className="px-5 pb-5 sm:px-8 sm:pb-8">
            <div className="flex items-start gap-5 px-3 py-6 sm:px-5">
              <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600"><LockKeyhole size={32} strokeWidth={1.9} /></span>
              <div className="min-w-0 pt-1">
                <h3 className="text-xl font-bold text-slate-900 sm:text-2xl">Protect your sign-in details</h3>
                <p className="mt-3 text-base leading-[1.8] text-slate-500 sm:text-lg">Never share your password, one-time passcode or mobile-money PIN. CelluLite Data will not ask you to disclose your PIN.</p>
              </div>
            </div>
            <SettingsLink href="/privacy" icon={<ShieldCheck size={31} />} title="Privacy information" description="How the service handles your information" />
            <SettingsLink href="/terms" icon={<FileText size={31} />} title="Terms of service" description="The terms for using CelluLite Data" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[44px] border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,.03)]">
          <SectionHeading icon={<CircleHelp size={25} />} title="Support" description="We're here when you need a hand." />
          <div className="p-5 sm:p-8">
            <SettingsLink href="/support" icon={<CircleHelp size={31} />} title="Help centre" description="Get help with orders, payments and your account" />
          </div>
        </section>

        <p className="px-3 text-center text-sm text-slate-400">Your name and Ghana phone number can be edited here. Email address changes and password reset are not yet available.</p>
      </div>
    </DashboardShell>
  );
}

function SectionHeading({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-center gap-5 border-b border-slate-100 px-5 py-7 sm:px-8 sm:py-8">
      <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600">{icon}</span>
      <div className="min-w-0"><h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">{title}</h2><p className="mt-2 text-base text-slate-500 sm:text-lg">{description}</p></div>
    </div>
  );
}

function SettingsLink({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <a href={href} className="group flex items-center gap-5 border-t border-slate-100 px-3 py-6 transition hover:bg-slate-50/70 sm:px-5">
      <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-sky-700">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-xl font-bold text-slate-900 sm:text-2xl">{title}</span><span className="mt-2 block text-base leading-7 text-slate-500 sm:text-lg">{description}</span></span>
      <ChevronRight size={29} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-700" />
    </a>
  );
}
