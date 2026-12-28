"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowLeft, ArrowUpRight, Bell, CheckCircle2, ChevronRight, CircleHelp,
  CreditCard, LockKeyhole, ShieldCheck, UserRound, Wallet,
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
      <div className="mx-auto max-w-5xl space-y-7 pb-8">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-sky-600">Your account</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Profile</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your account details and find your account tools.</p>
        </div>

        <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600">
              <UserRound size={23} />
            </span>
            <div>
              <h2 className="font-extrabold text-slate-900">Personal profile</h2>
              <p className="mt-1 text-xs text-slate-500">Your CelluLite Data account at a glance.</p>
            </div>
          </div>

          <div className="flex flex-col items-center px-5 py-8 text-center sm:px-8">
            <div className="grid h-28 w-28 place-items-center rounded-full border-[5px] border-sky-100 bg-sky-600 text-3xl font-black text-white shadow-sm ring-4 ring-sky-50">
              {initials}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <h2 className="text-2xl font-black tracking-tight text-slate-900">{user.name}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                <CheckCircle2 size={12} /> Active
              </span>
            </div>
            <p className="mt-1 max-w-full truncate text-sm text-slate-500">{user.email || "No email address added"}</p>
            <Link href="/settings" className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#050819] px-7 py-3.5 text-sm font-extrabold text-white transition hover:bg-slate-800">
              Edit profile <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="grid border-t border-slate-100 sm:grid-cols-2">
            <div className="border-b border-slate-100 px-5 py-5 sm:border-b-0 sm:border-r sm:px-6">
              <p className="text-xs font-bold text-slate-500">Full name</p>
              <p className="mt-2 break-words text-sm font-bold text-slate-900">{user.name}</p>
            </div>
            <div className="px-5 py-5 sm:px-6">
              <p className="text-xs font-bold text-slate-500">Ghana phone number</p>
              <p className="mt-2 text-sm font-bold text-slate-900">{user.phone || "Not provided"}</p>
            </div>
          </div>
        </section>

        <Panel title="Account activity" description="Quick access to your CelluLite Data activity" icon={<CreditCard size={20} />}>
          <Action href="/transactions" icon={<CreditCard size={19} />} title="Transactions" description="Review your data purchases and payment history" />
          <Action href="/wallet" icon={<Wallet size={19} />} title="Wallet" description="View your wallet balance and activity" />
          <Action href="/buy-data" icon={<ArrowUpRight size={19} />} title="Buy data" description="Browse available data bundles" />
        </Panel>

        <Panel title="Security & privacy" description="Information to help keep your account safe." icon={<ShieldCheck size={20} />}>
          <div className="flex items-start gap-3 rounded-xl p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600"><LockKeyhole size={19} /></span>
            <div>
              <p className="text-sm font-bold text-slate-900">Protect your sign-in details</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">Never share your password, one-time passcode or mobile-money PIN. CelluLite Data will not ask you to disclose your PIN.</p>
            </div>
          </div>
          <Action href="/settings" icon={<ShieldCheck size={19} />} title="Privacy and security settings" description="Manage your account settings and privacy information" />
        </Panel>

        <Panel title="Support" description="We're here when you need a hand." icon={<CircleHelp size={20} />}>
          <Action href="/support" icon={<CircleHelp size={19} />} title="Help centre" description="Get help with orders, payments and your account" />
          <Action href="/terms" icon={<Bell size={19} />} title="Terms of service" description="Read the terms for using CelluLite Data" />
        </Panel>
      </div>
    </DashboardShell>
  );
}

function Panel({ title, description, icon, children }: { title: string; description: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600">{icon}</span>
        <div><h2 className="font-extrabold text-slate-900">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>
      </div>
      <div className="space-y-1 p-3 sm:p-4">{children}</div>
    </section>
  );
}

function Action({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl p-3 transition hover:bg-slate-50">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-sky-700">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-900">{title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span></span>
      <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-700" />
    </Link>
  );
}
