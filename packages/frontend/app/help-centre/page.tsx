import Link from "next/link";
import { DashboardShell } from "../components/dashboard-shell";
import { BadgeHelp, PackageCheck, CircleDollarSign, Wifi, ArrowRight, Headset, ShieldCheck } from "lucide-react";

const topics = [
  { icon: PackageCheck, title: "Orders & delivery", description: "Find your order, understand its status and know what to do if data has not arrived.", href: "/transactions", action: "View transactions" },
  { icon: CircleDollarSign, title: "Payments & wallet", description: "Review payment records, wallet activity and payment status.", href: "/wallet", action: "Open wallet" },
  { icon: Wifi, title: "Buying data", description: "Choose a network, select a bundle and enter the correct recipient number.", href: "/buy-data", action: "Browse bundles" },
];

const faqs = [
  ["My payment is successful, but my data has not arrived yet.", "Open the order in Transactions and check its delivery status. A successful payment and a completed delivery are separate steps. Avoid paying for the same order again while delivery is processing."],
  ["What should I do if a payment is still pending?", "Allow the payment provider to confirm the transaction, then refresh the order details. Do not start another payment while the original payment outcome is uncertain."],
  ["Will a failed order automatically refund my payment?", "A failed delivery does not by itself confirm a refund. Check the payment and refund status shown on the order, and open a support request if you need an investigation."],
  ["What information should I include in a support request?", "Describe what happened and include the order reference if you have one. Never share your password, mobile-money PIN, one-time passcode or full card details."],
  ["Can I contact support without an account?", "You can browse these help articles without signing in. To submit a request and follow replies, sign in or create an account."],
];

export default function HelpCentrePage() {
  return (
    <DashboardShell active="/help-centre" publicMode>
      <div className="mx-auto max-w-6xl space-y-9 pb-10">
        <section className="relative overflow-hidden rounded-[30px] bg-[#102b49] px-6 py-10 text-white sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border-[36px] border-white/5" />
          <div className="relative max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-cyan-100"><BadgeHelp size={15} /> CELLULITE DATA HELP CENTRE</div>
            <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">Find the answers you need.</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">Quick guides for buying data, payments, orders and keeping your account safe.</p>
            <Link href="/support" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-extrabold text-[#102b49] transition hover:bg-cyan-300">Contact support <Headset size={17} /></Link>
          </div>
        </section>

        <section>
          <div className="mb-5"><p className="text-xs font-extrabold uppercase tracking-[.15em] text-sky-700">Browse by topic</p><h2 className="mt-1 text-2xl font-black text-slate-900">What do you need help with?</h2></div>
          <div className="grid gap-4 md:grid-cols-3">
            {topics.map(({ icon: Icon, title, description, href, action }) => <Link key={title} href={href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-lg">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-50 text-sky-700"><Icon size={22} /></span>
              <h3 className="mt-5 font-extrabold text-slate-900">{title}</h3><p className="mt-2 min-h-14 text-sm leading-6 text-slate-500">{description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-sky-700">{action} <ArrowRight size={15} className="transition group-hover:translate-x-1" /></span>
            </Link>)}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="mb-4 flex items-center gap-3"><BadgeHelp className="text-sky-700" size={22}/><div><h2 className="font-extrabold text-slate-900">Frequently asked questions</h2><p className="text-sm text-slate-500">Clear answers to common questions.</p></div></div>
          <div className="divide-y divide-slate-100">{faqs.map(([question, answer]) => <details key={question} className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-900">{question}<span className="text-xl text-sky-700 transition group-open:rotate-45">+</span></summary><p className="mt-3 pr-6 text-sm leading-7 text-slate-600">{answer}</p></details>)}</div>
        </section>

        <section className="flex flex-col gap-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex gap-3"><ShieldCheck className="mt-1 shrink-0 text-emerald-700" size={23}/><div><h2 className="font-extrabold text-emerald-950">Still need a hand?</h2><p className="mt-1 text-sm leading-6 text-emerald-900/80">Our support team can help investigate an order or account issue.</p></div></div>
          <Link href="/support" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#102b49] px-5 py-3 text-sm font-bold text-white transition hover:bg-sky-900"><Headset size={17}/> Go to support <ArrowRight size={16}/></Link>
        </section>
      </div>
    </DashboardShell>
  );
}
