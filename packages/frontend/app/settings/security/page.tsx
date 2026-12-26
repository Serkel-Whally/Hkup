"use client";

import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { ArrowLeft,AlertTriangle,LockKeyhole,ShieldCheck,Smartphone } from "lucide-react";

const tips=[
 {icon:LockKeyhole,title:"Keep your password private",body:"Use a unique password for CelluLite Data. Never send it to anyone, including someone claiming to be support."},
 {icon:Smartphone,title:"Protect mobile-money approvals",body:"Only approve a payment you initiated and have checked. Never disclose your MoMo PIN or one-time passcodes."},
 {icon:AlertTriangle,title:"Watch for impersonation",body:"Be cautious of messages promising free bundles, refunds or account upgrades in exchange for a fee, password or verification code."},
];
export default function SecurityPage(){
 const router=useRouter();
 return <DashboardShell active="/settings"><main className="mx-auto max-w-2xl pb-12">
  <button onClick={()=>router.push("/settings")} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Settings</button>
  <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Stay protected</p><h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Security & scam protection</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Simple ways to protect your account, payments and personal information.</p></div>
  <div className="space-y-3">{tips.map(({icon:Icon,title,body})=><section key={title} className="flex gap-4 border-y border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-[#0b1014] sm:px-5"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={20}/></span><div><h2 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{body}</p></div></section>)}</div>
  <div className="mt-5 flex items-start gap-3 rounded-xl bg-sky-50 p-4 text-sm leading-6 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200"><ShieldCheck size={19} className="mt-0.5 shrink-0"/> If you notice activity you do not recognise, change your password using the password reset option and contact our <a href="/support" className="font-semibold underline">support team</a>.</div>
 </main></DashboardShell>
}
