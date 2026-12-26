"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowUpRight, CheckCircle2, ChevronRight, CreditCard, Headphones,
  LockKeyhole, Palette, ShieldCheck, UserRound, Wallet,
} from "lucide-react";
import { getAuthSession } from "@/app/lib/auth";

type ProfileUser = { name: string; email: string; phone: string };

const profileLinks = [
  { href: "/wallet", icon: Wallet, title: "Wallet", description: "Balance, funding and wallet activity" },
  { href: "/transactions", icon: CreditCard, title: "Transactions", description: "Your data purchases and payment history" },
  { href: "/settings/account/personal-information", icon: UserRound, title: "Personal information", description: "Your name and phone number" },
  { href: "/settings/account/password", icon: LockKeyhole, title: "Password & security", description: "Keep your account protected" },
  { href: "/settings/appearance", icon: Palette, title: "Appearance", description: "Choose light or dark mode" },
  { href: "/support", icon: Headphones, title: "Help & support", description: "We're here when you need us" },
];

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUser>({ name: "Customer", email: "", phone: "" });

  useEffect(() => {
    const session = getAuthSession();
    if (session?.user) {
      setUser({
        name: session.user.name || "Customer",
        email: session.user.email || "",
        phone: session.user.phone || "",
      });
    }
  }, []);

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "C";

  return (
    <DashboardShell active="/profile">
      <main className="mx-auto max-w-3xl pb-12">
        <header className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">YOUR ACCOUNT</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">Profile</h1>
          </div>
          <Link href="/settings" aria-label="Open settings" className="grid h-10 w-10 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">
            <ArrowUpRight size={20} />
          </Link>
        </header>

        <section className="overflow-hidden rounded-[28px] bg-white dark:bg-[#0b1014]">
          <div
            className="relative flex min-h-[150px] items-start justify-center overflow-hidden bg-[#eaf3f5] px-5 pt-7 dark:bg-[#10191d]"
            style={{ backgroundImage: "radial-gradient(circle at 18px 18px, rgba(100,116,139,.15) 1.5px, transparent 2px), radial-gradient(circle at 54px 48px, rgba(100,116,139,.12) 2px, transparent 2.5px), linear-gradient(135deg, rgba(14,165,233,.07), transparent 55%)", backgroundSize: "42px 42px, 68px 68px, 100% 100%" }}
          >
            <div className="rounded-full border border-slate-300/70 bg-white/80 px-5 py-2.5 text-sm text-slate-600 shadow-sm backdrop-blur dark:border-slate-600/60 dark:bg-[#202a2d]/90 dark:text-slate-300">
              Good to have you here.
            </div>
          </div>
          <div className="relative px-5 pb-6 text-center sm:px-8">
            <div className="-mt-14 flex justify-center">
              <div className="grid h-28 w-28 place-items-center rounded-full border-[5px] border-white bg-gradient-to-br from-sky-700 to-cyan-500 text-3xl font-semibold tracking-wide text-white shadow-lg dark:border-[#0b1014]">
                {initials}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">{user.name}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={12} /> Active</span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{user.email || "Your CelluLite Data account"}</p>
            <Link href="/settings/account/personal-information" className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-slate-200 px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/5">
              Edit profile <ArrowUpRight size={15} />
            </Link>
            <div className="mx-auto mt-6 grid max-w-lg grid-cols-2 gap-3 border-t border-slate-100 pt-5 text-left dark:border-slate-800">
              <div className="min-w-0"><p className="text-[11px] uppercase tracking-wider text-slate-400">Email</p><p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-100">{user.email || "Not provided"}</p></div>
              <div className="min-w-0"><p className="text-[11px] uppercase tracking-wider text-slate-400">Phone number</p><p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-100">{user.phone || "Not provided"}</p></div>
            </div>
          </div>
        </section>

        <section className="mt-7">
          <div className="mb-2 px-1"><h2 className="text-lg font-semibold text-slate-950 dark:text-white">Your account</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage your details and CelluLite Data services.</p></div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {profileLinks.map(({ href, icon: Icon, title, description }) => (
              <Link key={href} href={href} className="group flex min-h-[78px] items-center gap-4 px-2 py-4 transition hover:bg-slate-50/80 dark:hover:bg-white/[.035] sm:px-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-[#1a2429] dark:text-slate-300"><Icon size={20} strokeWidth={1.8} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{description}</span></span>
                <ChevronRight size={19} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      </main>
    </DashboardShell>
  );
}
