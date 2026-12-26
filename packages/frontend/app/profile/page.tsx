"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowUpRight, CheckCircle2, ChevronRight, CreditCard, Headphones,
  Palette, UserRound, Wallet, Settings2, ShieldCheck,
} from "lucide-react";
import { getAuthSession } from "@/app/lib/auth";

type ProfileUser = { name: string; email: string; phone: string };

const accountLinks = [
  { href: "/settings/account/personal-information", icon: UserRound, title: "Personal information", description: "Manage your name and contact details" },
  { href: "/settings/appearance", icon: Palette, title: "Appearance", description: "Choose light or dark mode" },
  { href: "/support", icon: Headphones, title: "Help & support", description: "Get help with orders and payments" },
];

const serviceLinks = [
  { href: "/wallet", icon: Wallet, title: "My wallet", description: "View your balance and wallet activity" },
  { href: "/transactions", icon: CreditCard, title: "Transactions", description: "Review your purchases and payments" },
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
      <main className="mx-auto max-w-4xl space-y-7 pb-12">
        <header className="flex items-center justify-between pt-2">
          <div><p className="text-sm font-bold uppercase tracking-[.2em] text-cyan-700 dark:text-cyan-300">Your account</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950 dark:text-white">Profile</h1><p className="mt-2 text-lg text-slate-500 dark:text-slate-400">Your details and CelluLite Data account.</p></div>
          <Link href="/settings" aria-label="Open settings" className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-cyan-400 dark:border-slate-700 dark:bg-[#0b1014] dark:text-slate-300"><Settings2 size={22} /></Link>
        </header>

        <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <div className="relative flex min-h-[150px] items-start justify-center overflow-hidden bg-[#eaf3f5] px-5 pt-7 dark:bg-[#10191d]"
            style={{ backgroundImage: "radial-gradient(circle at 18px 18px, rgba(100,116,139,.15) 1.5px, transparent 2px), radial-gradient(circle at 54px 48px, rgba(100,116,139,.12) 2px, transparent 2.5px), linear-gradient(135deg, rgba(14,165,233,.07), transparent 55%)", backgroundSize: "42px 42px, 68px 68px, 100% 100%" }}>
            <div className="rounded-full border border-slate-300/70 bg-white/85 px-5 py-3 text-base text-slate-600 shadow-sm backdrop-blur dark:border-slate-600/60 dark:bg-[#202a2d]/90 dark:text-slate-300">Good to have you here.</div>
          </div>
          <div className="relative px-5 pb-7 text-center sm:px-8">
            <div className="-mt-14 flex justify-center"><div className="grid h-28 w-28 place-items-center rounded-full border-[5px] border-white bg-gradient-to-br from-cyan-700 to-sky-500 text-3xl font-semibold tracking-wide text-white shadow-lg dark:border-[#0b1014]">{initials}</div></div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2"><h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">{user.name}</h2><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={13} /> Active account</span></div>
            <p className="mt-2 text-base text-slate-500 dark:text-slate-400">{user.email || "Your CelluLite Data account"}</p>
            <Link href="/settings" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-white/5">Account settings <ArrowUpRight size={16} /></Link>
            <div className="mx-auto mt-6 grid max-w-xl grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-left dark:border-slate-800">
              <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Email address</p><p className="mt-2 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{user.email || "Not provided"}</p></div>
              <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Phone number</p><p className="mt-2 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{user.phone || "Not provided"}</p></div>
            </div>
          </div>
        </section>

        <ProfileGroup title="Account & preferences" description="Your personal details, appearance and support." items={accountLinks} />
        <ProfileGroup title="CelluLite services" description="Manage your money and view your activity." items={serviceLinks} />
      </main>
    </DashboardShell>
  );
}

function ProfileGroup({ title, description, items }: { title: string; description: string; items: { href: string; icon: React.ComponentType<{ size?: number }>; title: string; description: string }[] }) {
  return (
    <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
      <div className="px-5 py-5 sm:px-7"><h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2><p className="mt-2 text-base text-slate-500 dark:text-slate-400">{description}</p></div>
      <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">
        {items.map(({ href, icon: Icon, title: itemTitle, description: itemDescription }) => (
          <Link key={href} href={href} className="group flex min-h-[88px] items-center gap-4 border-b border-slate-100 px-1 py-4 last:border-b-0 dark:border-slate-800">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={24} /></span>
            <span className="min-w-0 flex-1"><span className="block text-lg font-semibold text-slate-900 dark:text-white">{itemTitle}</span><span className="mt-2 block text-base text-slate-500 dark:text-slate-400">{itemDescription}</span></span>
            <ChevronRight size={22} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </section>
  );
}
