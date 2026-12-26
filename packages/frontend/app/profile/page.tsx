"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowUpRight, CheckCircle2, ChevronRight, CircleHelp, CreditCard,
  LockKeyhole, ShieldCheck, UserRound, Wallet,
} from "lucide-react";
import { getAuthSession } from "@/app/lib/auth";

type ProfileUser = { name: string; email: string; phone: string };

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

  const initials = user.name.trim().split(/\\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "C";

  return (
    <DashboardShell active="/profile">
      <div className="mx-auto max-w-4xl space-y-7 pb-10">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Your space</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">Profile</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your account and everything connected to it.</p>
          </div>
          <Link href="/support" aria-label="Get help" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <CircleHelp size={19} />
          </Link>
        </header>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0d1319]">
          <div className="relative px-5 pb-6 pt-7 text-center sm:px-8 sm:pt-9">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-sky-50 to-transparent dark:from-sky-950/35 dark:to-transparent" />
            <div className="relative mx-auto grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-gradient-to-br from-sky-500 to-cyan-700 text-2xl font-bold text-white shadow-lg shadow-sky-900/10 dark:border-[#0d1319]">
              {initials}
            </div>
            <h2 className="relative mt-4 text-xl font-bold text-slate-950 dark:text-white">{user.name}</h2>
            <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">{user.email || "Email address not provided"}</p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              <CheckCircle2 size={14} /> Active account
            </div>
            <div className="mt-6 flex justify-center">
              <Link href="/settings" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400">
                Edit profile <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 divide-y divide-slate-100 border-t border-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
            <ProfileDetail label="Phone number" value={user.phone || "Not provided"} />
            <ProfileDetail label="Email address" value={user.email || "Not provided"} />
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeading title="Your account" description="The things you use most often." />
          <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1319]">
            <ProfileAction href="/settings" icon={<UserRound size={19} />} title="Personal information" description="Name, email and phone number" />
            <ProfileAction href="/wallet" icon={<Wallet size={19} />} title="Wallet" description="Check your balance and wallet activity" />
            <ProfileAction href="/transactions" icon={<CreditCard size={19} />} title="Transactions" description="Your data purchases and payment history" last />
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeading title="Help & protection" description="Support and information for a safer account." />
          <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1319]">
            <ProfileAction href="/settings" icon={<ShieldCheck size={19} />} title="Security & privacy" description="Account safety and privacy information" />
            <ProfileAction href="/support" icon={<CircleHelp size={19} />} title="Help centre" description="Get help with orders, payments or your account" last />
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}

function ProfileDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 px-5 py-4 sm:px-7">
      <p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">{value}</p>
    </div>
  );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return <div className="px-1"><h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2><p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p></div>;
}

function ProfileAction({ href, icon, title, description, last = false }: { href: string; icon: React.ReactNode; title: string; description: string; last?: boolean }) {
  return (
    <Link href={href} className={`group flex min-h-[76px] items-center gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-5 ${last ? "" : "border-b border-slate-100 dark:border-slate-800"}`}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-sky-400/10 dark:group-hover:text-sky-300">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span>
      <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-600" />
    </Link>
  );
}
