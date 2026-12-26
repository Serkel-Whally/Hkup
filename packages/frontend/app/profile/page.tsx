"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  CheckCircle2, ChevronRight, CreditCard, Headphones, Settings2,
  ShoppingBag, ShieldCheck, UserRound, Wallet,
} from "lucide-react";
import { getAuthSession } from "@/app/lib/auth";

type ProfileUser = { name: string; email: string; phone: string };

const accountItems = [
  { href: "/settings", icon: Settings2, title: "Account", description: "Manage your account, appearance and privacy" },
  { href: "/wallet", icon: Wallet, title: "Wallet", description: "View your balance and wallet activity" },
  { href: "/buy-data", icon: ShoppingBag, title: "Buy Data", description: "Purchase data bundles for any network" },
  { href: "/transactions", icon: CreditCard, title: "Transaction", description: "View your purchases and payment history" },
  { href: "/terms", icon: ShieldCheck, title: "Terms & Conditions", description: "The terms for using CelluLite Data" },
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
      <main className="mx-auto max-w-4xl space-y-7 pb-12 sm:space-y-8">
        <header className="pt-2">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-700 dark:text-cyan-300">Your account</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl">Profile</h1>
          <p className="mt-3 text-lg leading-7 text-slate-500 dark:text-slate-400">Manage your CelluLite Data account and services.</p>
        </header>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<UserRound size={25} />} title="Profile information" description="Your signed-in account details." />
          <div className="border-t border-slate-100 p-4 dark:border-slate-800 sm:p-6">
            <div className="flex min-w-0 items-center gap-4 rounded-[22px] bg-slate-50 p-4 dark:bg-slate-900/70 sm:p-5">
              <div aria-label={`${user.name} avatar`} className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-700 to-sky-500 text-xl font-bold tracking-wide text-white shadow-sm">{initials}</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Signed-in account</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-semibold text-slate-900 dark:text-white">{user.name}</h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={13} /> Active</span>
                </div>
                <p className="mt-1 truncate text-base text-slate-500 dark:text-slate-400">{user.email || "No email address"}</p>
                {user.phone && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{user.phone}</p>}
              </div>
            </div>
            <Link href="/settings" className="mt-5 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-5 text-base font-semibold text-white transition hover:bg-slate-800 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400">
              Manage account settings <ChevronRight size={19} />
            </Link>
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<Settings2 size={25} />} title="Account" description="Everything you need to manage your account." />
          <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">
            {accountItems.map(({ href, icon: Icon, title, description }) => (
              <ProfileLink key={href} href={href} icon={<Icon size={25} />} title={title} description={description} />
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <SectionHeading icon={<Headphones size={25} />} title="Support" description="We're here when you need a hand." />
          <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">
            <ProfileLink href="/support" icon={<Headphones size={25} />} title="Help centre" description="Get help with orders, payments and your account" />
          </div>
        </section>
      </main>
    </DashboardShell>
  );
}

function SectionHeading({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-center gap-4 px-5 py-6 sm:px-7 sm:py-7">
      <span className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span>
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{title}</h2>
        <p className="mt-2 text-base leading-6 text-slate-500 dark:text-slate-400">{description}</p>
      </div>
    </div>
  );
}

function ProfileLink({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <Link href={href} className="group flex min-h-[94px] items-center gap-4 border-t border-slate-100 px-1 py-4 transition first:border-t-0 hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-white/[.035] sm:px-2">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold text-slate-900 dark:text-white">{title}</span>
        <span className="mt-2 block text-base leading-6 text-slate-500 dark:text-slate-400">{description}</span>
      </span>
      <ChevronRight size={23} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
    </Link>
  );
}
