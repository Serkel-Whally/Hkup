"use client";

import Link from "next/link";
import { useTheme } from "@/app/providers";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowLeft, ArrowUpRight, Check, ChevronRight, CircleHelp, FileText,
  LockKeyhole, Monitor, Moon, Palette, ShieldCheck, Sun, UserRound,
} from "lucide-react";

const themeOptions = [
  { value: "light", label: "Light", description: "A bright, clear appearance.", icon: Sun },
  { value: "dark", label: "Dark", description: "A darker interface for low-light use.", icon: Moon },
  { value: "system", label: "System", description: "Follow your device appearance.", icon: Monitor },
] as const;

export default function SettingsPage() {
  const { theme, cycleTheme } = useTheme();

  const chooseTheme = (value: string) => {
    if (value === theme) return;
    // The provider exposes a cycle action; advance until the requested mode is active.
    const order = ["system", "light", "dark"];
    const current = order.indexOf(theme);
    const target = order.indexOf(value);
    if (current >= 0 && target >= 0) {
      for (let step = 0; step < (target - current + order.length) % order.length; step += 1) {
        cycleTheme();
      }
    }
  };

  return (
    <DashboardShell active="/settings">
      <div className="mx-auto max-w-5xl space-y-7 pb-8">
        <div>
          <Link href="/profile" className="inline-flex items-center gap-2 text-sm font-bold text-sky-700 transition hover:text-sky-900"><ArrowLeft size={16} /> Back to profile</Link>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[.16em] text-sky-600">Personalise your experience</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Manage how Hkup looks and find the tools for your account.</p>
        </div>

        <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700"><Palette size={19} /></span>
            <div><h2 className="font-extrabold text-slate-900">Appearance</h2><p className="mt-1 text-xs leading-5 text-slate-500">Choose the look that feels comfortable. Your choice is saved on this device.</p></div>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-6">
            {themeOptions.map(({ value, label, description, icon: Icon }) => {
              const selected = theme === value;
              return (
                <button key={value} type="button" onClick={() => chooseTheme(value)} aria-pressed={selected}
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
            <div><h2 className="font-extrabold text-slate-900">Account</h2><p className="mt-1 text-xs text-slate-500">Review your personal information.</p></div>
          </div>
          <div className="p-3 sm:p-4">
            <SettingsLink href="/profile" icon={<UserRound size={18} />} title="Personal information" description="View your name, email address and phone number" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><ShieldCheck size={19} /></span>
            <div><h2 className="font-extrabold text-slate-900">Security & privacy</h2><p className="mt-1 text-xs text-slate-500">Helpful guidance for keeping your account safe.</p></div>
          </div>
          <div className="space-y-1 p-3 sm:p-4">
            <div className="flex items-start gap-3 rounded-xl p-3"><LockKeyhole size={18} className="mt-0.5 text-slate-500" /><div><p className="text-sm font-bold text-slate-800">Keep your sign-in details safe</p><p className="mt-1 text-xs leading-5 text-slate-500">Never share your password, one-time passcode or mobile-money PIN. Hkup will not ask you to disclose your PIN.</p></div></div>
            <SettingsLink href="/privacy" icon={<ShieldCheck size={18} />} title="Privacy information" description="Read how the service handles your information" />
            <SettingsLink href="/terms" icon={<FileText size={18} />} title="Terms of service" description="Review the terms for using Hkup" />
          </div>
        </section>

        <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700"><CircleHelp size={19} /></span>
            <div><h2 className="font-extrabold text-slate-900">Support</h2><p className="mt-1 text-xs text-slate-500">Need assistance with an order or your account?</p></div>
          </div>
          <div className="p-3 sm:p-4"><SettingsLink href="/support" icon={<CircleHelp size={18} />} title="Help centre" description="Get help with orders, payments and your account" /></div>
        </section>

        <p className="px-1 text-center text-xs text-slate-400">Some account details can currently be viewed from your profile. Editing and password-management options depend on the account services available.</p>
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
