"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { logout as logoutSession } from "@/app/lib/auth";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { ArrowLeft, ChevronRight, CircleHelp, Eye, LockKeyhole, LogOut, Palette, ShieldCheck, UserRound, Bell } from "lucide-react";
import { toast } from "sonner";

const items = [
  { href: "/settings/account", icon: UserRound, title: "Account", description: "Personal information, email and password" },
  { href: "/settings/appearance", icon: Palette, title: "Appearance", description: "Choose light or dark mode" },
  { href: "/notifications", icon: Bell, title: "Notifications", description: "Updates about orders and your account" },
  { href: "/privacy", icon: Eye, title: "Privacy", description: "Read how your information is handled" },
  { href: "/settings/security", icon: ShieldCheck, title: "Security & scam protection", description: "Keep your account and payments safe" },
  { href: "/support", icon: CircleHelp, title: "Help & support", description: "Get help with an order or account issue" },
];

export default function SettingsPage() {
  const router = useRouter();
  async function signOut() {
    const revoked = await logoutSession();
    router.replace("/login");
    if (revoked) toast.success("You have been logged out.");
    else toast.warning("Signed out on this device. Other sessions could not be checked.");
  }
  return (
    <DashboardShell active="/settings">
      <main className="mx-auto max-w-3xl pb-12">
        <button type="button" onClick={() => router.back()} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Back</button>
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Your preferences</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Settings</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Manage your CelluLite Data account and preferences.</p>
        </div>
        <div className="overflow-hidden border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1014]">
          {items.map(({href,icon:Icon,title,description},index)=>(
            <Link key={href} href={href} className={`group flex min-h-[82px] items-center gap-4 px-4 py-4 transition hover:bg-slate-50 dark:hover:bg-white/[.035] sm:px-5 ${index===items.length-1?"":"border-b border-slate-100 dark:border-slate-800"}`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={21}/></span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{description}</span></span>
              <ChevronRight size={19} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-500"/>
            </Link>
          ))}
        </div>
        <button type="button" onClick={signOut} className="mt-8 flex min-h-[68px] w-full items-center gap-4 border-y border-rose-100 px-4 text-left text-rose-600 transition hover:bg-rose-50 dark:border-rose-950 dark:text-rose-400 dark:hover:bg-rose-950/20 sm:px-5">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-rose-50 dark:bg-rose-950/50"><LogOut size={21}/></span>
          <span className="flex-1 text-[15px] font-medium">Log out</span><ChevronRight size={19}/>
        </button>
      </main>
    </DashboardShell>
  );
}
