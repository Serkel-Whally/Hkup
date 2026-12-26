"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { logout as logoutSession } from "@/app/lib/auth";
import { DashboardShell } from "@/app/components/dashboard-shell";
import {
  ArrowLeft, Bell, ChevronRight, CircleHelp, Eye, Info, LogOut,
  Palette, ShieldCheck, Smartphone, UserRound, WalletCards,
} from "lucide-react";
import { toast } from "sonner";

const settingsItems = [
  { icon: WalletCards, title: "Subscriptions", description: "Explore available data services and offers", href: "/buy-data" },
  { icon: Smartphone, title: "Linked devices", description: "Manage devices where you access your account", href: "/settings/devices" },
  { icon: UserRound, title: "Account", description: "Personal information, email and phone number", href: "/settings/account" },
  { icon: ShieldCheck, title: "Security", description: "Password and account protection", href: "/settings/security" },
  { icon: Eye, title: "Privacy", description: "Your information and privacy preferences", href: "/privacy" },
  { icon: Bell, title: "Notifications", description: "Manage important account and payment updates", href: "/notifications" },
  { icon: Palette, title: "Appearance", description: "Chat theme, app colours and display", href: "/settings/appearance" },
  { icon: CircleHelp, title: "Help & support", description: "Get help with orders, payments and your account", href: "/support" },
  { icon: Info, title: "About CelluLite Data", description: "Information, terms and privacy policy", href: "/about" },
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
        <header className="mb-5 flex items-center gap-3">
          <button type="button" onClick={() => router.push("/profile")} aria-label="Back to profile" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">
            <ArrowLeft size={20} />
          </button>
          <div><p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">MAKE IT YOURS</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">Settings</h1></div>
        </header>

        <div
          className="mb-5 flex min-h-[112px] items-center justify-center rounded-[24px] bg-[#eaf3f5] px-5 text-center dark:bg-[#10191d]"
          style={{ backgroundImage: "radial-gradient(circle at 18px 18px, rgba(100,116,139,.15) 1.5px, transparent 2px), radial-gradient(circle at 54px 48px, rgba(100,116,139,.12) 2px, transparent 2.5px)", backgroundSize: "42px 42px, 68px 68px" }}
        >
          <p className="max-w-sm text-sm text-slate-600 dark:text-slate-300">A few simple controls to make your CelluLite Data experience feel right.</p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {settingsItems.map(({ icon: Icon, title, description, href }) => (
            <Link key={title} href={href} className="group flex min-h-[82px] items-center gap-4 px-2 py-4 transition hover:bg-slate-50/80 dark:hover:bg-white/[.035] sm:px-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-[#1a2429] dark:text-slate-300"><Icon size={20} strokeWidth={1.8} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium text-slate-900 dark:text-slate-100">{title}</span><span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{description}</span></span>
              <ChevronRight size={19} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>

        <button type="button" onClick={signOut} className="mt-6 flex min-h-[76px] w-full items-center gap-4 rounded-2xl px-2 text-left transition hover:bg-rose-50 dark:hover:bg-rose-950/20 sm:px-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"><LogOut size={20} /></span>
          <span className="flex-1"><span className="block text-[15px] font-medium text-rose-600 dark:text-rose-400">Log out</span><span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">Sign out of this device</span></span>
          <ChevronRight size={19} className="text-rose-400" />
        </button>
      </main>
    </DashboardShell>
  );
}
