"use client";

import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { useTheme } from "@/app/providers";
import { ArrowLeft,Check,Moon,Sun } from "lucide-react";

const options=[
 {value:"light" as const,title:"Light",description:"A bright, clean interface for daytime.",icon:Sun},
 {value:"dark" as const,title:"Dark",description:"A darker interface with reduced screen glare.",icon:Moon},
];
export default function AppearancePage(){
 const router=useRouter();const {theme,setTheme}=useTheme();
 return <DashboardShell active="/settings"><main className="mx-auto max-w-2xl pb-12">
  <button onClick={()=>router.push("/settings")} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Settings</button>
  <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Personalise</p><h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Appearance</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Choose how CelluLite Data looks on this device.</p></div>
  <div className="space-y-3">{options.map(({value,title,description,icon:Icon})=>{const active=theme===value;return <button key={value} type="button" aria-pressed={active} onClick={()=>setTheme(value)} className={`flex min-h-[90px] w-full items-center gap-4 border-y px-4 py-5 text-left transition sm:px-5 ${active?"border-sky-400 bg-sky-50/70 dark:border-sky-500 dark:bg-sky-950/30":"border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0b1014] dark:hover:bg-white/[.035]"}`}><span className={`grid h-12 w-12 place-items-center rounded-full ${active?"bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950":"bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}><Icon size={22}/></span><span className="flex-1"><span className="block text-base font-medium text-slate-900 dark:text-white">{title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span>{active&&<Check size={20} className="text-sky-600 dark:text-sky-300"/>}</button>})}</div>
  <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">Your selection is saved on this device. System mode is not offered in this settings screen.</p>
 </main></DashboardShell>
}
