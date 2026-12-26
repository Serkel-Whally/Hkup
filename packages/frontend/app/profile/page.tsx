"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowUpRight, CheckCircle2, ChevronRight, CreditCard, LockKeyhole,
  ShieldCheck, UserRound, Wallet,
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
      <main className="mx-auto max-w-6xl space-y-6 pb-8">
        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <div className="flex flex-col gap-5 border-b border-slate-200 bg-gradient-to-r from-sky-50 via-white to-emerald-50 p-5 dark:border-slate-800 dark:from-slate-900 dark:via-[#101820] dark:to-emerald-950/30 md:flex-row md:items-center md:justify-between md:p-7">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-xl font-bold text-white shadow-sm">{initials}</div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{user.name}</h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={12} /> Active</span>
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">CelluLite Data customer account</p>
                <p className="mt-1 truncate text-sm text-sky-700 dark:text-sky-300">{user.email || "No email address available"}</p>
              </div>
            </div>
            <Link href="/settings/account/personal-information" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-600">Edit profile <ArrowUpRight size={16} /></Link>
          </div>

          <div className="grid gap-3 p-5 md:grid-cols-3 md:p-7">
            <ProfileInfo icon={<UserRound size={18} />} label="Full name" value={user.name} />
            <ProfileInfo icon={<span className="text-base font-semibold">@</span>} label="Email address" value={user.email || "Not provided"} />
            <ProfileInfo icon={<span className="text-base font-semibold">☎</span>} label="Phone number" value={user.phone || "Not provided"} />
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <ProfilePanel title="Account overview" subtitle="Manage your personal details and account access.">
              <ProfileAction href="/settings/account/personal-information" icon={<UserRound size={18} />} title="Personal information" description="Update your name and phone number" />
              <ProfileAction href="/settings/account/password" icon={<LockKeyhole size={18} />} title="Password" description="Request a secure password reset link" />
              <ProfileAction href="/settings/account/email" icon={<ShieldCheck size={18} />} title="Email address" description="View the email connected to your account" />
            </ProfilePanel>
          </div>

          <div className="space-y-6">
            <ProfilePanel title="Your activity" subtitle="Quick access to your CelluLite Data activity.">
              <ProfileAction href="/transactions" icon={<CreditCard size={18} />} title="Transactions" description="Review your data purchases" />
              <ProfileAction href="/wallet" icon={<Wallet size={18} />} title="Wallet" description="View your wallet and activity" />
              <ProfileAction href="/buy-data" icon={<ArrowUpRight size={18} />} title="Buy data" description="Explore available bundles" />
            </ProfilePanel>
            <ProfilePanel title="Preferences & support" subtitle="Make the app work the way you prefer.">
              <ProfileAction href="/settings" icon={<LockKeyhole size={18} />} title="Settings" description="Appearance, privacy and security options" />
              <ProfileAction href="/support" icon={<ShieldCheck size={18} />} title="Help & support" description="Get help with orders and payments" />
            </ProfilePanel>
          </div>
        </section>
      </main>
    </DashboardShell>
  );
}

function ProfilePanel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0b1014] sm:p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function ProfileInfo({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">{icon}</div>
      <p className="mt-3 text-xs font-medium uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-2 break-words text-base font-semibold text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function ProfileAction({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-sky-200 hover:bg-sky-50/60 dark:border-slate-800 dark:hover:border-sky-900 dark:hover:bg-sky-950/20">
      <span className="rounded-xl bg-slate-100 p-2.5 text-slate-600 transition group-hover:bg-white group-hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-slate-900 dark:group-hover:text-sky-300">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">{title}</span>
        <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{description}</span>
      </span>
      <ChevronRight size={17} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-700" />
    </Link>
  );
}
