"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  Bell, CheckCircle2, ChevronRight, CreditCard, FileText, Headphones, LockKeyhole,
  Settings2, ShieldCheck, UserRound, Wallet,
} from "lucide-react";
import { getAuthSession } from "@/app/lib/auth";

type ProfileUser = { name: string; email: string; phone: string };

const accountItems = [
  { href: "/settings", icon: UserRound, title: "Personal information", description: "Your name and contact details" },
  { href: "/wallet", icon: Wallet, title: "Wallet", description: "View your balance and wallet activity" },
  { href: "/transactions", icon: CreditCard, title: "Transactions", description: "View your payment history" },
];

const preferenceItems = [
  { href: "/notifications", icon: Bell, title: "Notifications", description: "Stay updated on payments and orders" },
  { href: "/settings#security", icon: LockKeyhole, title: "Security", description: "Keep your account protected" },
  { href: "/privacy", icon: ShieldCheck, title: "Privacy", description: "How your information is handled" },
  { href: "/terms", icon: FileText, title: "Terms of service", description: "Review the service terms" },
  { href: "/support", icon: Headphones, title: "Help & support", description: "Get assistance whenever you need it" },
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
      <main className="mx-auto w-full max-w-3xl space-y-7 pb-12 sm:space-y-8">
        <header className="flex items-center justify-between pt-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-cyan-700 dark:text-cyan-300">Your account</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">Profile</h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Your details, services and account preferences.</p>
          </div>
          <Link href="/settings" aria-label="Open settings" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-[#10171d] dark:text-slate-300 dark:hover:bg-slate-800">
            <Settings2 size={19} />
          </Link>
        </header>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
          <div className="relative px-5 pb-6 pt-7 sm:px-7 sm:pb-7 sm:pt-8">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[32px] border-cyan-500/[.06]" />
            <div className="relative flex flex-col items-center text-center">
              <div aria-label={`${user.name} avatar`} className="grid h-24 w-24 place-items-center rounded-full border-[3px] border-cyan-500/25 bg-gradient-to-br from-cyan-700 to-sky-500 text-2xl font-bold tracking-wide text-white shadow-lg shadow-cyan-950/10">
                {initials}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <h2 className="max-w-full truncate text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">{user.name}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={13} /> Active</span>
              </div>
              <p className="mt-1 max-w-full truncate text-sm text-slate-500 dark:text-slate-400">{user.email || "Add an email address to your account"}</p>
              {user.phone ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{user.phone}</p> : null}
              <Link href="/settings" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-slate-950 px-6 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">
                Edit profile <ChevronRight size={17} />
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 border-t border-slate-100 bg-slate-50/70 dark:border-slate-800 dark:bg-[#0e151b] sm:grid-cols-2">
            <div className="px-5 py-4 sm:border-r sm:border-slate-200 sm:px-7 dark:sm:border-slate-800">
              <p className="text-[11px] font-bold uppercase tracking-[.14em] text-slate-400">Email address</p>
              <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">{user.email || "Not provided"}</p>
            </div>
            <div className="border-t border-slate-200 px-5 py-4 sm:border-t-0 sm:px-7 dark:border-slate-800">
              <p className="text-[11px] font-bold uppercase tracking-[.14em] text-slate-400">Phone number</p>
              <p className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">{user.phone || "Not provided"}</p>
            </div>
          </div>
        </section>

        <ProfileSection title="Account" description="Manage your personal details and services">
          {accountItems.map(({ href, icon: Icon, title, description }) => (
            <ProfileLink key={href} href={href} icon={<Icon size={21} />} title={title} description={description} />
          ))}
        </ProfileSection>

        <ProfileSection title="Preferences & support" description="Notifications, privacy and assistance">
          {preferenceItems.map(({ href, icon: Icon, title, description }) => (
            <ProfileLink key={href} href={href} icon={<Icon size={21} />} title={title} description={description} />
          ))}
          <ProfileLink href="/settings" icon={<Settings2 size={21} />} title="Settings" description="Appearance and personal account preferences" />
        </ProfileSection>
      </main>
    </DashboardShell>
  );
}

function ProfileSection({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
      <div className="px-5 py-5 sm:px-6">
        <h2 className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <div className="border-t border-slate-100 px-4 dark:border-slate-800 sm:px-5">{children}</div>
    </section>
  );
}

function ProfileLink({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <Link href={href} className="group flex min-h-[76px] items-center gap-3 border-t border-slate-100 px-1 py-3 first:border-t-0 transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-white/[.035] sm:gap-4 sm:px-2">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-cyan-50 group-hover:text-cyan-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-cyan-950/50 dark:group-hover:text-cyan-300">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</span>
      </span>
      <ChevronRight size={19} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-cyan-600 dark:group-hover:text-cyan-300" />
    </Link>
  );
}
