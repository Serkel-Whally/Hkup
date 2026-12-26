"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { logout as logoutSession } from "@/app/lib/auth";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowLeft, ChevronRight, CircleHelp, Info, LogOut, Palette,
  ShieldCheck, UserRound, Bell, Eye,
} from "lucide-react";
import { toast } from "sonner";

const groups = [
  {
    label: "Account",
    description: "Your personal details and preferences",
    items: [
      { href: "/settings/account", icon: UserRound, title: "Account", description: "Personal information, email address and password" },
      { href: "/privacy", icon: Eye, title: "Privacy", description: "How CelluLite Data handles your information" },
    ],
  },
  {
    label: "Security",
    description: "Keep your account and activity protected",
    items: [
      { href: "/settings/security", icon: ShieldCheck, title: "Security", description: "Protect your sign-in details and payments" },
      { href: "/notifications", icon: Bell, title: "Notifications", description: "Updates about orders and your account" },
    ],
  },
  {
    label: "Preferences & support",
    description: "Make CelluLite Data feel right for you",
    items: [
      { href: "/settings/appearance", icon: Palette, title: "Appearance", description: "Choose light or dark mode" },
      { href: "/support", icon: CircleHelp, title: "Help centre", description: "Get help with orders, payments and your account" },
      { href: "/about", icon: Info, title: "About CelluLite Data", description: "Learn about the service and how it works" },
      { href: "/terms", icon: Info, title: "Terms of service", description: "Read the terms for using CelluLite Data" },
    ],
  },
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
        <header className="mb-6 flex items-center gap-3">
          <button type="button" onClick={() => router.push("/profile")} aria-label="Back to profile" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:text-sky-700 dark:border-slate-800 dark:bg-[#101820] dark:text-slate-300 dark:hover:border-sky-700 dark:hover:text-sky-300">
            <ArrowLeft size={19} />
          </button>
          <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-sky-700 dark:text-sky-300">Personalise</p><h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">Settings</h1></div>
        </header>

        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.label} aria-label={group.label}>
              <div className="mb-2 px-1"><h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">{group.label}</h2><p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{group.description}</p></div>
              <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1014]">
                {group.items.map(({ href, icon: Icon, title, description }, index) => (
                  <Link key={href} href={href} className={`group flex min-h-[76px] items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-white/[.035] sm:px-5 ${index ? "border-t border-slate-100 dark:border-slate-800" : ""}`}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-sky-950/50 dark:group-hover:text-sky-300"><Icon size={19} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</span></span>
                    <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-600 dark:group-hover:text-sky-300" />
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        <button type="button" onClick={signOut} className="mt-7 flex min-h-[68px] w-full items-center gap-3 rounded-[22px] border border-rose-200 bg-white px-4 text-left text-rose-600 shadow-sm transition hover:bg-rose-50 dark:border-rose-950 dark:bg-[#0b1014] dark:text-rose-400 dark:hover:bg-rose-950/20 sm:px-5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 dark:bg-rose-950/50"><LogOut size={19} /></span>
          <span className="flex-1"><span className="block text-sm font-semibold">Log out</span><span className="mt-0.5 block text-xs text-rose-500/80 dark:text-rose-400/70">Sign out of this device</span></span>
          <ChevronRight size={18} />
        </button>
      </main>
    </DashboardShell>
  );
}
