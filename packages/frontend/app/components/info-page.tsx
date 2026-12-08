"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Headset } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { FooterLinks } from "./footer-links";

export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  function goBack() {
    const previous = document.referrer;
    if (previous) {
      try {
        if (new URL(previous).origin === window.location.origin) { router.back(); return; }
      } catch { /* Fall back to the public landing page. */ }
    }
    router.push("/");
  }
  return (
    <main className="min-h-screen bg-[#f7f9fc] text-[#142238]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0879c9] font-black text-white" >C</span><span className="font-extrabold tracking-tight text-slate-900">CelluLite Data</span></Link>
          <div className="flex items-center gap-2"><ThemeToggle /><Link href="/login" className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100">Log in</Link></div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-12">
        <button type="button" onClick={goBack} className="inline-flex items-center gap-2 text-sm font-bold text-sky-700 hover:text-sky-900"><ArrowLeft size={16} /> Go back</button>
        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
          <article className="min-w-0 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
            <div className="bg-[#102b49] px-6 py-8 text-white sm:px-9 sm:py-10"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-cyan-200">CelluLite Data / Information</p><h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Information to help you use the service and understand your account and orders.</p></div>
            <div className="info-content space-y-7 px-6 py-7 text-sm leading-7 text-slate-600 sm:px-9 sm:py-9">{children}</div>
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-5 sm:px-9"><Link href="/support" className="inline-flex items-center gap-2 text-sm font-extrabold text-sky-700 hover:text-sky-900">Visit support <ArrowUpRight size={16} /></Link></div>
          </article>
          <aside className="space-y-4 lg:sticky lg:top-6">
            <div className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm"><span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-700"><Headset size={19} /></span><h2 className="mt-4 font-extrabold text-slate-900">Need a hand?</h2><p className="mt-2 text-xs leading-5 text-slate-500">Find guidance for orders, payments, and using your account.</p><Link href="/support" className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-[#0879c9] px-4 py-3 text-xs font-extrabold text-white hover:bg-[#0668ad]">Go to help centre</Link></div>
            <div className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-xs font-extrabold uppercase tracking-[.15em] text-slate-400">More information</h2><FooterLinks /></div>
          </aside>
        </div>
      </div>
      <footer className="mt-8 border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8"><p>© {new Date().getFullYear()} CelluLite Data</p><p>Clear information. Better connected.</p></div></footer>
    </main>
  );
}