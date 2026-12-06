"use client";

import Link from "next/link";
import { DashboardShell } from "../components/dashboard-shell";
import {
  ArrowRight, ArrowUpRight, BadgeHelp, CheckCircle2, CircleDollarSign,
  ClipboardList, Clock3, Headset, LockKeyhole, PackageCheck, Search,
  ShieldCheck, Smartphone, Wifi,
} from "lucide-react";

const topics = [
  { icon: PackageCheck, title: "Orders & delivery", description: "Track an order, understand its status, or check a delayed bundle.", href: "/transactions", action: "View transactions" },
  { icon: CircleDollarSign, title: "Payments & wallet", description: "Find your payment record and check whether a payment went through.", href: "/wallet", action: "Open wallet" },
  { icon: Wifi, title: "Buying data", description: "Get help choosing a network, bundle size and recipient number.", href: "/buy-data", action: "Browse bundles" },
  { icon: Smartphone, title: "Your account", description: "Review your profile and the details connected to your account.", href: "/profile", action: "View profile" },
];

export default function SupportPage() {
  return (
    <DashboardShell active="/support">
      <div className="mx-auto max-w-6xl space-y-7 pb-10">
        <section className="relative overflow-hidden rounded-[30px] bg-[#102b49] px-6 py-8 text-white sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border-[36px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-24 right-28 h-52 w-52 rounded-full bg-cyan-400/10 blur-2xl" />
          <div className="relative max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-cyan-100"><Headset size={14} /> HKUP HELP CENTRE</div>
            <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">How can we help you?</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Find answers about buying data, payments, delivery and managing your Hkup account.</p>
            <Link href="/transactions" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-extrabold text-[#102b49] transition hover:bg-cyan-300">Check an order <ArrowRight size={17} /></Link>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-sky-700">Browse help topics</p><h2 className="mt-1 text-xl font-black text-slate-900">What do you need help with?</h2></div>
            <span className="hidden text-xs text-slate-400 sm:block">Choose a topic to get started</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {topics.map(({ icon: Icon, title, description, href, action }) => (
              <Link key={title} href={href} className="group flex min-h-40 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-700"><Icon size={21} /></span>
                <span className="min-w-0 flex-1"><span className="block font-extrabold text-slate-900">{title}</span><span className="mt-2 block text-sm leading-6 text-slate-500">{description}</span><span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-sky-700">{action}<ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700"><Clock3 size={19} /></span><div><h2 className="font-extrabold text-slate-900">Payment or delivery taking longer?</h2><p className="mt-1 text-xs text-slate-500">A few checks can help you avoid duplicate payments.</p></div></div>
            <ol className="mt-5 space-y-4">
              {[
                "Open your transactions and find the order using its reference.",
                "Check both the payment status and the delivery status.",
                "If payment is still pending, wait for the provider's confirmation before trying again.",
                "If you were charged but the order did not complete, keep the reference, amount and payment confirmation for investigation.",
              ].map((step, index) => <li key={step} className="flex gap-3 text-sm leading-6 text-slate-600"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-black text-slate-700">{index + 1}</span><span>{step}</span></li>)}
            </ol>
            <Link href="/transactions" className="mt-5 inline-flex items-center gap-2 text-sm font-extrabold text-sky-700 hover:text-sky-900">Go to transactions <ArrowRight size={16} /></Link>
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-center gap-3 text-emerald-800"><ShieldCheck size={20} /><h2 className="font-extrabold">Stay safe</h2></div>
              <p className="mt-3 text-sm leading-6 text-emerald-900/80">Never share your mobile-money PIN, password, one-time passcode or full card details with anyone claiming to help you.</p>
              <div className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-800"><LockKeyhole size={14} /> Keep private details private</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><ClipboardList size={19} /></span><h2 className="font-extrabold text-slate-900">Before contacting support</h2></div>
              <p className="mt-3 text-sm leading-6 text-slate-500">Have your order reference, purchase date, amount and a description of the issue ready. Do not include PINs or passwords.</p>
              <Link href="/terms" className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-sky-700">Service information <ArrowUpRight size={14} /></Link>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white px-5 py-5 sm:px-6">
          <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><BadgeHelp size={20} /></span><div><h2 className="font-extrabold text-slate-900">Still need a hand?</h2><p className="mt-1 text-sm leading-6 text-slate-500">Dedicated support contact details have not yet been configured for this service. We have not added an unverified phone number or email address here.</p><p className="mt-3 text-xs leading-5 text-slate-400">For now, use the account and transaction pages above to review the information available to you.</p></div></div>
        </section>
      </div>
    </DashboardShell>
  );
}
