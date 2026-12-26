"use client";

import { useEffect,useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { getAuthSession } from "@/app/lib/auth";
import { ArrowUpRight,ChevronRight,ClipboardList,Wallet,Settings,UserRound } from "lucide-react";

type ProfileUser={name:string;email:string;phone:string};
export default function ProfilePage(){
 const [user,setUser]=useState<ProfileUser>({name:"Customer",email:"",phone:""});
 useEffect(()=>{const session=getAuthSession();if(session?.user)setUser({name:session.user.name||"Customer",email:session.user.email||"",phone:session.user.phone||""});},[]);
 const initials=user.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()||"C";
 return <DashboardShell active="/profile"><main className="mx-auto max-w-3xl space-y-7 pb-12">
  <div className="pt-1"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Your account</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Profile</h1></div>
  <section className="border-y border-slate-200 bg-white px-5 py-8 text-center dark:border-slate-800 dark:bg-[#0b1014] sm:py-10">
   <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-sky-500 to-cyan-700 text-2xl font-bold text-white shadow-lg shadow-sky-900/15">{initials}</div>
   <h2 className="mt-4 text-xl font-semibold text-slate-950 dark:text-white">{user.name}</h2><p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">{user.email||"Email address not provided"}</p>
   <Link href="/settings/account/personal-information" className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300">Edit personal information <ArrowUpRight size={15}/></Link>
  </section>
  <section><h2 className="mb-3 px-1 text-sm font-semibold text-slate-500 dark:text-slate-400">Your activity</h2><div className="overflow-hidden border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1014]">
   <ProfileLink href="/wallet" icon={<Wallet size={20}/>} title="Wallet" description="Balance and wallet activity"/>
   <ProfileLink href="/transactions" icon={<ClipboardList size={20}/>} title="Transactions" description="Your data purchases and payment records" last/>
  </div></section>
  <section><h2 className="mb-3 px-1 text-sm font-semibold text-slate-500 dark:text-slate-400">Manage your account</h2><div className="overflow-hidden border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1014]">
   <ProfileLink href="/settings" icon={<Settings size={20}/>} title="Settings" description="Account, appearance, notifications and privacy" last/>
  </div></section>
 </main></DashboardShell>
}
function ProfileLink({href,icon,title,description,last=false}:{href:string;icon:React.ReactNode;title:string;description:string;last?:boolean}){
 return <Link href={href} className={`group flex min-h-[78px] items-center gap-4 px-4 py-4 transition hover:bg-slate-50 dark:hover:bg-white/[.035] sm:px-5 ${last?"":"border-b border-slate-100 dark:border-slate-800"}`}><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span><ChevronRight size={19} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-500"/></Link>
}
