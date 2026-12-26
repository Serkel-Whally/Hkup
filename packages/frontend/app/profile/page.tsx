"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowUpRight, CheckCircle2, ChevronRight, CreditCard, LockKeyhole,
  ShieldCheck, UserRound, Wallet, Headphones, Settings2,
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
      <main className="mx-auto max-w-4xl space-y-6 pb-10">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-sky-700 dark:text-sky-300">Your space</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">Profile</h1>
          </div>
          <Link href="/settings" aria-label="Open settings" className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:text-sky-700 dark:border-slate-800 dark:bg-[#101820] dark:text-slate-300 dark:hover:border-sky-700 dark:hover:text-sky-300">
            <Settings2 size={19} />
          </Link>
        </header>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <div className="h-24 bg-gradient-to-r from-sky-100 via-cyan-50 to-emerald-100 dark:from-[#102633] dark:via-[#10202a] dark:to-[#102c28]" />
          <div className="px-5 pb-5 sm:px-7">
            <div className="-mt-11 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex min-w-0 items-end gap-4">
                <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full border-4 border-white bg-slate-900 text-2xl font-bold tracking-wide text-white shadow-md dark:border-[#0b1014] dark:bg-sky-900">{initials}</div>
                <div className="min-w-0 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-xl font-bold text-slate-950 dark:text-white">{user.name}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={12} /> Active</span>
                  </div>
                  <p className="mt-1 max-w-[260px] truncate text-sm text-slate-500 dark:text-slate-400">{user.email || "No email address available"}</p>
                </div>
              </div>
              <Link href="/settings/account/personal-information" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-700 dark:hover:bg-sky-950/30 dark:hover:text-sky-200">Edit profile <ArrowUpRight size={15} /></Link>
            </div>
            <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900/70">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-500 dark:bg-slate-800 dark:text-slate-300"><UserRound size={17} /></span>
                <div className="min-w-0"><p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Full name</p><p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{user.name}</p></div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-900/70">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-500 dark:bg-slate-800 dark:text-slate-300"><Headphones size={17} /></span>
                <div className="min-w-0"><p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Phone number</p><p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{user.phone || "Not provided"}</p></div>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-2">
          <ProfilePanel title="Account" subtitle="Your details and account protection">
            <ProfileAction href="/settings/account/personal-information" icon={<UserRound size={19} />} title="Personal information" description="Update your name and phone number" />
            <ProfileAction href="/settings/account/password" icon={<LockKeyhole size={19} />} title="Password" description="Manage your sign-in security" />
            <ProfileAction href="/settings/account/email" icon={<ShieldCheck size={19} />} title="Email address" description="View the email connected to your account" />
          </ProfilePanel>
          <ProfilePanel title="Your CelluLite" subtitle="Your wallet, purchases and preferences">
            <ProfileAction href="/wallet" icon={<Wallet size={19} />} title="My wallet" description="View your balance and wallet activity" />
            <ProfileAction href="/transactions" icon={<CreditCard size={19} />} title="Transactions" description="Review your data purchases and payments" />
            <ProfileAction href="/buy-data" icon={<ArrowUpRight size={19} />} title="Buy data" description="Explore available data bundles" />
            <ProfileAction href="/settings" icon={<Settings2 size={19} />} title="Settings" description="Appearance, privacy and notifications" />
            <ProfileAction href="/support" icon={<Headphones size={19} />} title="Help & support" description="Get help with orders and payments" />
          </ProfilePanel>
        </div>
      </main>
    </DashboardShell>
  );
}

function ProfilePanel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0b1014] sm:p-5">
      <div className="mb-3 px-1"><h2 className="text-base font-bold text-slate-950 dark:text-white">{title}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p></div>
      <div className="space-y-1">{children}</div>
    </section>
  );
}

function ProfileAction({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <Link href={href} className="group flex min-h-[68px] items-center gap-3 rounded-2xl px-2.5 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-900/80">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-sky-950/50 dark:group-hover:text-sky-300">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</span><span className="mt-0.5 block text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</span></span>
      <ChevronRight size={17} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-600 dark:group-hover:text-sky-300" />
    </Link>
  );
}
