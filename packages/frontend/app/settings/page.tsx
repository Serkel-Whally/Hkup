"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { logout as logoutSession } from "@/app/lib/auth";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { ArrowLeft, ChevronRight, CircleHelp, Eye, Info, LogOut, Palette, ShieldCheck, UserRound, Bell } from "lucide-react";
import { toast } from "sonner";

const sections = [
  { label: "Account", items: [
    { href: "/settings/account", icon: UserRound, title: "Account", description: "Personal information, email and password" },
  ]},
  { label: "Preferences", items: [
    { href: "/privacy", icon: Eye, title: "Privacy", description: "How CelluLite Data handles your information" },
    { href: "/settings/security", icon: ShieldCheck, title: "Security", description: "Protect your sign-in details and payments" },
    { href: "/notifications", icon: Bell, title: "Notifications", description: "Updates about orders and your account" },
    { href: "/settings/appearance", icon: Palette, title: "Appearance", description: "Choose light or dark mode" },
  ]},
  { label: "Help", items: [
    { href: "/support", icon: CircleHelp, title: "Help & support", description: "Get help with an order or account issue" },
    { href: "/about", icon: Info, title: "About CelluLite Data", description: "Learn about the service and how it works" },
  ]},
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
        <button type="button" onClick={() => router.push("/profile")} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-sky-600 dark:text-slate-400"><ArrowLeft size={17}/> Back</button>
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600 dark:text-sky-400">Make it yours</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Settings</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Manage your account, preferences and privacy.</p>
        </div>
        <div className="space-y-7">
          {sections.map((section) => (
            <section key={section.label} aria-label={section.label}>
              <h2 className="mb-2 px-4 text-sm font-semibold text-slate-500 dark:text-slate-400">{section.label}</h2>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1014]">
                {section.items.map(({href,icon:Icon,title,description},index)=>(
                  <Link key={href} href={href} className={`group flex min-h-[82px] items-center gap-4 px-4 py-4 transition hover:bg-slate-50 dark:hover:bg-white/[.035] sm:px-5 ${index===section.items.length-1?"":"border-b border-slate-100 dark:border-slate-800"}`}>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={21}/></span>
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-sm leading-5 text-slate-500 dark:text-slate-400">{description}</span></span>
                    <ChevronRight size={19} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-500"/>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
        <button type="button" onClick={signOut} className="mt-8 flex min-h-[72px] w-full items-center gap-4 rounded-2xl border border-rose-100 bg-white px-4 text-left text-rose-600 transition hover:bg-rose-50 dark:border-rose-950 dark:bg-[#0b1014] dark:text-rose-400 dark:hover:bg-rose-950/20 sm:px-5">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-rose-50 dark:bg-rose-950/50"><LogOut size={21}/></span>
          <span className="flex-1 text-[15px] font-medium">Log out</span><ChevronRight size={19}/>
        </button>
      </main>
    </DashboardShell>
  );
}
