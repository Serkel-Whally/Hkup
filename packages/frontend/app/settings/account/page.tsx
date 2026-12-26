"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { ArrowLeft, ChevronRight, KeyRound, Mail, UserRound } from "lucide-react";

const rows = [
  {href:"/settings/account/personal-information",icon:UserRound,title:"Personal information",description:"Keep your name and contact details up to date"},
  {href:"/settings/account/password",icon:KeyRound,title:"Password",description:"Request a secure password reset link"},
  {href:"/settings/account/email",icon:Mail,title:"Email address",description:"View the email connected to your account"},
];

export default function AccountSettingsPage(){
 const router=useRouter();
 return <DashboardShell active="/settings"><main className="mx-auto max-w-3xl pb-12">
  <button onClick={()=>router.push("/settings")} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Settings</button>
  <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Your account</p><h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Account</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Manage your personal details and sign-in information.</p></div>
  <section aria-label="Account settings" className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1014]">
   {rows.map(({href,icon:Icon,title,description},i)=><Link key={href} href={href} className={`group flex min-h-[86px] items-center gap-4 px-4 py-4 transition hover:bg-slate-50 dark:hover:bg-white/[.035] sm:px-5 ${i===rows.length-1?"":"border-b border-slate-100 dark:border-slate-800"}`}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={21}/></span><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{description}</span></span><ChevronRight size={19} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-500"/></Link>)}
  </section>
 </main></DashboardShell>
}
