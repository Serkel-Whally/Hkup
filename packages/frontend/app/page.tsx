import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Check, CircleHelp, Clock3, LockKeyhole, Smartphone, Zap } from "lucide-react";
import { LandingHeader } from "./components/landing-header";

const networks = [
  { name: "MTN", logo: "/mtn.svg", tone: "bg-[#fff7cc]" },
  { name: "Telecel", logo: "/Telecel_Group.png", tone: "bg-[#ffe8e8]" },
  { name: "AirtelTigo", logo: "/airtel.svg", tone: "bg-[#ffe8f1]" },
];

const benefits = [
  { icon: Zap, title: "Quick checkout", text: "Choose a bundle and complete your order in a few simple steps." },
  { icon: LockKeyhole, title: "Secure payments", text: "Payments are handled through the payment options shown at checkout." },
  { icon: Clock3, title: "Order history", text: "Keep your purchase references and check order progress in one place." },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f9fc] text-[#142238]">
      <LandingHeader />

      <section className="relative">
        <div className="pointer-events-none absolute -right-40 -top-28 h-[34rem] w-[34rem] rounded-full bg-sky-200/45 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-emerald-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 md:grid-cols-[1.05fr_.95fr] md:py-24">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3.5 py-2 text-xs font-extrabold uppercase tracking-[.12em] text-[#0879c9] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Your data, made simple
            </div>
            <h1 className="text-[2.7rem] font-black leading-[1.08] tracking-[-.045em] text-[#102139] sm:text-6xl">Stay connected.<br /><span className="text-[#0879c9]">On your terms.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">Find data bundles across Ghana’s major networks, send data to someone else, and keep every order within reach.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/buy-data" className="inline-flex items-center gap-3 rounded-2xl bg-[#0879c9] px-6 py-4 text-sm font-extrabold text-white shadow-xl shadow-sky-900/15 transition hover:-translate-y-0.5 hover:bg-[#0668ad]">Explore bundles <ArrowRight size={18} /></Link>
              <Link href="/signup" className="inline-flex items-center rounded-2xl border border-slate-300 bg-white px-6 py-4 text-sm font-extrabold text-slate-700 transition hover:border-sky-300 hover:text-[#0879c9]">Create an account</Link>
            </div>
            <div className="mt-11 border-t border-slate-200 pt-6">
              <p className="mb-4 text-xs font-extrabold uppercase tracking-[.16em] text-slate-400">Choose your network</p>
              <div className="flex flex-wrap gap-3">
                {networks.map((network) => <div key={network.name} className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm"><span className={`grid h-9 w-9 place-items-center rounded-xl ${network.tone}`}><Image src={network.logo} alt="" width={25} height={25} className="h-6 w-6 object-contain" /></span><span className="text-sm font-bold text-slate-700">{network.name}</span></div>)}
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[510px]">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-sky-300/50 via-cyan-100/30 to-emerald-200/60 blur-xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-[#102b49] p-5 shadow-[0_35px_90px_-35px_rgba(15,48,82,.45)] sm:p-7">
              <div className="flex items-center justify-between">
                <div><p className="text-xs font-bold uppercase tracking-[.16em] text-sky-200/70">Bundle preview</p><p className="mt-1 text-lg font-extrabold text-white">A better way to top up</p></div>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-emerald-200">Simple & clear</span>
              </div>
              <div className="mt-7 rounded-[1.5rem] bg-white p-5 text-slate-900 sm:p-6">
                <div className="flex items-center justify-between"><span className="text-sm font-bold text-slate-500">Popular bundles</span><span className="text-xs font-bold text-[#0879c9]">View all</span></div>
                <div className="mt-5 space-y-3">
                  {[{size:"5 GB",validity:"30 days",price:"GH₵ 25.00",tag:"Popular"},{size:"10 GB",validity:"30 days",price:"GH₵ 45.00",tag:"Great value"},{size:"2 GB",validity:"7 days",price:"GH₵ 10.00",tag:"Flexible"}].map((item) => <div key={item.size} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5"><div><div className="flex items-center gap-2"><p className="text-lg font-black">{item.size}</p><span className="rounded-full bg-sky-100 px-2 py-1 text-[10px] font-extrabold text-sky-700">{item.tag}</span></div><p className="mt-1 text-xs text-slate-500">{item.validity} validity</p></div><p className="text-sm font-extrabold text-[#0879c9]">{item.price}</p></div>)}
                </div>
                <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"><Check size={16} /> Review your bundle and recipient before payment</div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[["01","Choose"],["02","Pay"],["03","Track"]].map(([number,label]) => <div key={number} className="rounded-xl bg-white/10 p-3"><p className="text-xs font-black text-cyan-200">{number}</p><p className="mt-1 text-xs font-bold text-white">{label}</p></div>)}
              </div>
            </div>
            <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl sm:flex"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Smartphone size={19} /></span><div><p className="text-xs font-bold text-slate-400">Made for Ghana</p><p className="text-sm font-extrabold text-slate-800">Your network, your choice</p></div></div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-10 sm:px-8 md:grid-cols-3">
          {benefits.map(({icon:Icon,title,text}) => <div key={title} className="flex gap-4 rounded-2xl p-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-50 text-[#0879c9]"><Icon size={21} /></span><div><h2 className="font-extrabold text-slate-900">{title}</h2><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p></div></div>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <div className="flex flex-col justify-between gap-6 rounded-[2rem] bg-gradient-to-r from-[#0879c9] to-[#05a88b] p-7 text-white sm:p-10 md:flex-row md:items-center">
          <div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-white/70">Ready when you are</p><h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Find the bundle that works for you.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/85">Browse current offers and check the details before placing your order.</p></div>
          <Link href="/buy-data" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-[#0879c9] transition hover:bg-sky-50">Browse data bundles <ArrowUpRight size={17} /></Link>
        </div>
      </section>

      <footer className="bg-[#0b1d32] text-white">
        <div className="mx-auto max-w-[1280px] px-5 pb-7 pt-10 sm:px-8 sm:pt-12">
          <div className="overflow-x-auto pb-5">
            <div className="flex min-w-[760px] flex-row items-start gap-10 border-b border-white/10 pb-9 lg:min-w-0 lg:gap-14">
              <div className="w-[34%] max-w-[390px] shrink-0">
                <Link href="/" className="inline-flex items-center gap-3" aria-label="CelluLite Data home">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#0b8cdb] to-[#075da8] text-xl font-black text-white">C</span>
                  <span className="text-xl font-black tracking-[-.04em]">CelluLite <span className="text-cyan-300">Data</span></span>
                </Link>
                <p className="mt-4 max-w-xs text-sm leading-6 text-slate-300">A simpler way to explore mobile data bundles across Ghana. Find an option that fits, place your order and keep track of it in one place.</p>
                <Link href="/buy-data" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-cyan-300 transition hover:text-white">
                  Explore bundles <ArrowRight size={16} />
                </Link>
              </div>

              <div className="min-w-[130px] flex-1">
                <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[.18em] text-cyan-300">Product</p>
                <nav className="flex flex-col gap-3 text-sm font-medium text-slate-300" aria-label="Product links">
                  <Link href="/buy-data" className="w-fit transition hover:text-white">Browse bundles</Link>
                  <Link href="/signup" className="w-fit transition hover:text-white">Create an account</Link>
                  <Link href="/login" className="w-fit transition hover:text-white">Log in</Link>
                </nav>
              </div>

              <div className="min-w-[130px] flex-1">
                <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[.18em] text-cyan-300">Company</p>
                <nav className="flex flex-col gap-3 text-sm font-medium text-slate-300" aria-label="Company links">
                  <Link href="/about" className="w-fit transition hover:text-white">About CelluLite Data</Link>
                </nav>
              </div>

              <div className="min-w-[150px] flex-1">
                <p className="mb-4 text-[11px] font-extrabold uppercase tracking-[.18em] text-cyan-300">Help & resources</p>
                <nav className="flex flex-col gap-3 text-sm font-medium text-slate-300" aria-label="Help and resource links">
                  <Link href="/support" className="w-fit transition hover:text-white">Help centre</Link>
                  <Link href="/privacy" className="w-fit transition hover:text-white">Privacy</Link>
                  <Link href="/terms" className="w-fit transition hover:text-white">Terms</Link>
                </nav>
              </div>
            </div>
          </div>

          <div className="flex flex-row flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-5 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} CelluLite Data. All rights reserved.</p>
            <Link href="/support" className="inline-flex items-center gap-2 font-semibold text-slate-300 transition hover:text-white">
              <CircleHelp size={15} className="text-cyan-300" /> Need help? Visit our help centre
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}