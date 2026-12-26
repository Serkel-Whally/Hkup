"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft,ArrowUpRight,Headset } from "lucide-react";
import { FooterLinks } from "./footer-links";

export function InfoPage({title,children}:{title:string;children:React.ReactNode}){
 const router=useRouter();
 function goBack(){if(window.history.length>1)router.back();else router.push("/");}
 return <main className="min-h-screen bg-[#f6f8fb] text-[#142238] dark:bg-[#090f14] dark:text-slate-100">
  <div className="mx-auto max-w-6xl px-5 pb-14 pt-8 sm:px-8 sm:pt-12">
   <button type="button" onClick={goBack} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"><ArrowLeft size={16}/> Back</button>
   <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
    <article className="min-w-0 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0d151c]">
     <div className="relative overflow-hidden bg-[#102b49] px-6 py-9 text-white sm:px-9 sm:py-12"><div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[40px] border-white/[.06]"/><p className="relative text-xs font-bold uppercase tracking-[.2em] text-cyan-200">CelluLite Data · Information</p><h1 className="relative mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1><p className="relative mt-3 max-w-2xl text-sm leading-6 text-slate-300">Clear information about using the service, your account and your orders.</p></div>
     <div className="info-content space-y-7 px-6 py-7 text-sm leading-7 text-slate-600 dark:text-slate-300 sm:px-9 sm:py-9">{children}</div>
     <div className="border-t border-slate-100 px-6 py-5 dark:border-slate-800 sm:px-9"><Link href="/support" className="inline-flex items-center gap-2 text-sm font-bold text-sky-700 hover:text-sky-900 dark:text-sky-300">Visit support <ArrowUpRight size={16}/></Link></div>
    </article>
    <aside className="space-y-4 lg:sticky lg:top-6">
     <div className="rounded-[22px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d151c]"><span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><Headset size={19}/></span><h2 className="mt-4 font-semibold text-slate-900 dark:text-white">Need a hand?</h2><p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">Find guidance for orders, payments and using your account.</p><Link href="/support" className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-[#0879c9] px-4 py-3 text-xs font-bold text-white hover:bg-[#0668ad]">Go to help centre</Link></div>
     <div className="rounded-[22px] border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d151c]"><h2 className="mb-4 text-xs font-bold uppercase tracking-[.15em] text-slate-400">More information</h2><FooterLinks/></div>
    </aside>
   </div>
  </div>
  <footer className="border-t border-slate-200 dark:border-slate-800"><div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-7 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8"><p>© {new Date().getFullYear()} CelluLite Data</p><p>Clear information. Better connected.</p></div></footer>
 </main>
}
