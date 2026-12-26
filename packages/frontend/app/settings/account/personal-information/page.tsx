"use client";

import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { authHeaders,getAuthSession,saveAuthSession } from "@/app/lib/auth";
import { ArrowLeft,Mail,UserRound } from "lucide-react";

type AccountUser={name:string;email:string;phone:string};
export default function PersonalInformationPage(){
 const router=useRouter();
 const [user,setUser]=useState<AccountUser>({name:"Customer",email:"",phone:""});
 const [draft,setDraft]=useState({name:"Customer",phone:""});
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState<{kind:"success"|"error";text:string}|null>(null);
 useEffect(()=>{const session=getAuthSession();if(session?.user){const current={name:session.user.name||"Customer",email:session.user.email||"",phone:session.user.phone||""};setUser(current);setDraft({name:current.name,phone:current.phone});}},[]);
 async function save(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setSaving(true);setMessage(null);
  try{
   const response=await fetch("/backend/api/auth/profile",{method:"PATCH",headers:{"Content-Type":"application/json",...authHeaders()},body:JSON.stringify(draft),cache:"no-store"});
   const data=await response.json().catch(()=>({}));
   if(!response.ok||!data.user)throw new Error(data.error||"Unable to update your information.");
   const updated={name:data.user.name||"Customer",email:data.user.email||user.email,phone:data.user.phone||""};setUser(updated);setDraft({name:updated.name,phone:updated.phone});
   const session=getAuthSession();if(session)saveAuthSession({...session,user:{...session.user,...updated}});
   setMessage({kind:"success",text:"Your personal information has been updated."});
  }catch(error){setMessage({kind:"error",text:error instanceof Error?error.message:"Unable to update your information."});}
  finally{setSaving(false);}
 }
 return <DashboardShell active="/settings"><main className="mx-auto max-w-2xl pb-12">
  <button onClick={()=>router.push("/settings/account")} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Account</button>
  <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Account details</p><h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Personal information</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Update the name and mobile number associated with your account.</p></div>
  <form onSubmit={save} className="space-y-5 border-y border-slate-200 bg-white px-4 py-6 dark:border-slate-800 dark:bg-[#0b1014] sm:px-6">
   <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-900"><span className="grid h-11 w-11 place-items-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><UserRound size={20}/></span><div className="min-w-0"><p className="text-sm font-semibold text-slate-900 dark:text-white">{user.name}</p><p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p></div></div>
   {message&&<p role="status" className={`rounded-xl p-3 text-sm ${message.kind==="success"?"bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300":"bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"}`}>{message.text}</p>}
   <div><label htmlFor="account-name" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">Full name</label><input id="account-name" required maxLength={100} autoComplete="name" value={draft.name} onChange={e=>setDraft(v=>({...v,name:e.target.value}))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-sky-950"/></div>
   <div><label htmlFor="account-phone" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">Ghana mobile number</label><input id="account-phone" type="tel" autoComplete="tel" placeholder="0241234567" value={draft.phone} onChange={e=>setDraft(v=>({...v,phone:e.target.value}))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-sky-950"/><p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Enter a valid Ghana mobile number. Leave blank if you do not want one saved.</p></div>
   <div><label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">Email address</label><div className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"><Mail size={17}/><span className="truncate">{user.email||"Not available"}</span><span className="ml-auto text-xs">View only</span></div><p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Email changes are not currently supported. Visit the email settings page for details.</p></div>
   <button disabled={saving} className="min-h-12 w-full rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 sm:w-auto">{saving?"Saving…":"Save changes"}</button>
  </form>
 </main></DashboardShell>
}
