"use client";

import { useEffect,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { getAuthSession } from "@/app/lib/auth";
import { ArrowLeft,KeyRound,Mail } from "lucide-react";

export default function PasswordSettingsPage(){
 const router=useRouter();const [email,setEmail]=useState("");const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");
 useEffect(()=>{setEmail(getAuthSession()?.user.email||"");},[]);
 async function requestReset(){
  if(!email)return;setBusy(true);setNotice("");
  try{const response=await fetch("/backend/api/auth/forgot-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Unable to request a reset link.");setNotice(data.message||"If recovery is configured, a reset link will be sent to your email.");}
  catch(error){setNotice(error instanceof Error?error.message:"Unable to request a reset link.");}
  finally{setBusy(false);}
 }
 return <DashboardShell active="/settings"><main className="mx-auto max-w-2xl pb-12">
  <button onClick={()=>router.push("/settings/account")} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Account</button>
  <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Login and security</p><h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Password</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Use a secure, private reset link to choose a new password.</p></div>
  <section className="space-y-5 border-y border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-[#0b1014] sm:px-6">
   <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><KeyRound size={20}/></span><div><h2 className="font-semibold text-slate-900 dark:text-white">Reset your password</h2><p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">We will request a password reset email for the address below. The link expires after a limited time and can only be used once.</p></div></div>
   <div><label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">Account email</label><div className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"><Mail size={17}/><span className="truncate">{email||"No email found on this session"}</span></div></div>
   {notice&&<p role="status" className="rounded-xl bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950/40 dark:text-sky-200">{notice}</p>}
   <button type="button" disabled={!email||busy} onClick={requestReset} className="min-h-12 w-full rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 sm:w-auto">{busy?"Requesting…":"Send password reset link"}</button>
   <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">If the email does not arrive, check your spam folder or contact <Link href="/support" className="font-semibold text-sky-600 hover:underline">support</Link>. Password recovery depends on email delivery being configured.</p>
  </section>
 </main></DashboardShell>
}
