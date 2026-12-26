"use client";

import { useEffect,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { getAuthSession } from "@/app/lib/auth";
import { ArrowLeft,Mail,ShieldCheck } from "lucide-react";

export default function EmailSettingsPage(){
 const router=useRouter();const [email,setEmail]=useState("");
 useEffect(()=>{setEmail(getAuthSession()?.user.email||"");},[]);
 return <DashboardShell active="/settings"><main className="mx-auto max-w-2xl pb-12">
  <button onClick={()=>router.push("/settings/account")} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Account</button>
  <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Account details</p><h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Email address</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">The email address currently connected to your CelluLite Data account.</p></div>
  <section className="border-y border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-[#0b1014] sm:px-6">
   <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Mail size={20}/></span><div className="min-w-0"><p className="text-xs text-slate-500 dark:text-slate-400">Current email</p><p className="mt-1 break-all text-sm font-semibold text-slate-900 dark:text-white">{email||"No email address available"}</p></div></div>
   <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">Changing your login email is not available in the current account service. This page is view-only; your email has not been changed.</div>
   <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">If you no longer have access to this inbox, contact <Link href="/support" className="font-semibold text-sky-600 hover:underline">support</Link> before creating another account.</p>
  </section>
 </main></DashboardShell>
}
