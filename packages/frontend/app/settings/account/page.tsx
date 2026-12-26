"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { ArrowLeft, ChevronRight, KeyRound, Mail, ShieldCheck, UserRound } from "lucide-react";

const rows = [
  {href:"/settings/account/personal-information",icon:UserRound,title:"Personal information",description:"Your name and mobile number"},
  {href:"/settings/account/password",icon:KeyRound,title:"Password",description:"Request a secure password reset link"},
  {href:"/settings/account/email",icon:Mail,title:"Email address",description:"View the email connected to your account"},
  {href:"/settings/security",icon:ShieldCheck,title:"Security & scam protection",description:"Practical steps to protect your account"},
];

export default function AccountSettingsPage(){
 const router=useRouter();
 return <DashboardShell active="/settings"><main className="mx-auto max-w-3xl pb-12">
  <button onClick={()=>router.push("/settings")} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Back</button>
  <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Settings</p><h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Account</h1><p className="mt-2 mb-7 text-sm text-slate-500 dark:text-slate-400">Manage the details and sign-in information for your account.</p>
  <div className="overflow-hidden border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1014]">{rows.map(({href,icon:Icon,title,description},i)=><Link key={href} href={href} className={`group flex min-h-[82px] items-center gap-4 px-4 py-4 transition hover:bg-slate-50 dark:hover:bg-white/[.035] sm:px-5 ${i===rows.length-1?"":"border-b border-slate-100 dark:border-slate-800"}`}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={21}/></span><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span><ChevronRight size={19} className="text-slate-400 group-hover:text-sky-500"/></Link>)}</div>
 </main></DashboardShell>
}
