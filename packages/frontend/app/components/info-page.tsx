"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Headset, ShieldCheck, FileText, Moon, Sun } from "lucide-react";
import { useTheme } from "../providers";

export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  const isPrivacy = title.toLowerCase().includes("privacy");

  return (
    <main className={isDark ? "min-h-screen bg-black text-white transition-colors" : "min-h-screen bg-white text-slate-950 transition-colors"}>
      <header className={isDark ? "border-b border-white/10 bg-black" : "border-b border-slate-200 bg-white"}>
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="CelluLite Data home" className={isDark ? "text-[22px] font-semibold tracking-[-.055em] text-white sm:text-2xl" : "text-[22px] font-semibold tracking-[-.055em] text-slate-950 sm:text-2xl"}>CelluLite Data</Link>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setTheme(isDark ? "light" : "dark")} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"} title={isDark ? "Switch to light theme" : "Switch to dark theme"} className={isDark ? "grid h-10 w-10 place-items-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white" : "grid h-10 w-10 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-950"}>
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <Link href="/support" aria-label="Contact support" className={isDark ? "grid h-10 w-10 place-items-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white" : "grid h-10 w-10 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-950"}><Headset size={20} /></Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[820px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <button type="button" onClick={goBack} className={isDark ? "inline-flex items-center gap-2 rounded-full text-sm font-medium text-white/60 transition hover:text-white" : "inline-flex items-center gap-2 rounded-full text-sm font-medium text-slate-500 transition hover:text-slate-950"}><ArrowLeft size={16} /> Go back</button>

        <div className="mt-12 text-center sm:mt-16">
          <div className={isDark ? "mx-auto inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-white/45" : "mx-auto inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-slate-500"}><ShieldCheck size={14} /> CelluLite Data · Legal</div>
          <h1 className={isDark ? "mt-5 text-[38px] font-normal leading-tight tracking-[-.045em] text-white sm:text-6xl" : "mt-5 text-[38px] font-normal leading-tight tracking-[-.045em] text-slate-950 sm:text-6xl"}>{title}</h1>
          <p className={isDark ? "mx-auto mt-5 max-w-xl text-sm leading-6 text-white/55 sm:text-base" : "mx-auto mt-5 max-w-xl text-sm leading-6 text-slate-500 sm:text-base"}>Please read this information carefully to understand the service and how it handles your information.</p>
        </div>

        <nav aria-label="Legal documents" className={isDark ? "mt-10 flex flex-wrap justify-center gap-3 border-b border-white/15 pb-7 text-sm" : "mt-10 flex flex-wrap justify-center gap-3 border-b border-slate-200 pb-7 text-sm"}>
          <Link href="/terms" aria-current={!isPrivacy ? "page" : undefined} className={!isPrivacy ? (isDark ? "rounded-full bg-white px-4 py-2 font-semibold text-black" : "rounded-full bg-slate-950 px-4 py-2 font-semibold text-white") : (isDark ? "rounded-full border border-white/20 px-4 py-2 text-white/65 transition hover:border-white/50 hover:text-white" : "rounded-full border border-slate-300 px-4 py-2 text-slate-600 transition hover:border-slate-500 hover:text-slate-950")}><FileText size={14} className="mr-2 inline" />Terms of Service</Link>
          <Link href="/privacy" aria-current={isPrivacy ? "page" : undefined} className={isPrivacy ? (isDark ? "rounded-full bg-white px-4 py-2 font-semibold text-black" : "rounded-full bg-slate-950 px-4 py-2 font-semibold text-white") : (isDark ? "rounded-full border border-white/20 px-4 py-2 text-white/65 transition hover:border-white/50 hover:text-white" : "rounded-full border border-slate-300 px-4 py-2 text-slate-600 transition hover:border-slate-500 hover:text-slate-950")}><ShieldCheck size={14} className="mr-2 inline" />Privacy Policy</Link>
        </nav>

        <article className={isDark ? "legal-document mx-auto mt-9 max-w-[740px] space-y-8 text-[15px] leading-[1.85] text-white/75 sm:mt-12 sm:text-base [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-white [&_p]:my-4 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-white [&_a]:text-white [&_a]:underline [&_a]:underline-offset-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6" : "legal-document mx-auto mt-9 max-w-[740px] space-y-8 text-[15px] leading-[1.85] text-slate-700 sm:mt-12 sm:text-base [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-slate-950 [&_p]:my-4 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-slate-950 [&_a]:text-slate-950 [&_a]:underline [&_a]:underline-offset-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6"}>
          {children}
        </article>

        <div className={isDark ? "mt-14 border-t border-white/15 pt-7" : "mt-14 border-t border-slate-200 pt-7"}>
          <p className={isDark ? "text-sm text-white/45" : "text-sm text-slate-500"}>Questions about this document?</p>
          <Link href="/support" className={isDark ? "mt-3 inline-flex items-center gap-2 text-sm font-semibold text-white transition hover:text-white/70" : "mt-3 inline-flex items-center gap-2 text-sm font-semibold text-slate-950 transition hover:text-slate-600"}>Contact CelluLite support <ArrowUpRight size={16} /></Link>
        </div>
      </div>

      <footer className={isDark ? "border-t border-white/10" : "border-t border-slate-200"}>
        <div className={isDark ? "mx-auto flex max-w-5xl flex-col gap-3 px-5 py-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-8" : "mx-auto flex max-w-5xl flex-col gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8"}>
          <p>© {new Date().getFullYear()} CelluLite Data. All rights reserved.</p>
          <div className="flex gap-5"><Link href="/terms" className="transition hover:opacity-70">Terms</Link><Link href="/privacy" className="transition hover:opacity-70">Privacy</Link><Link href="/help-centre" className="transition hover:opacity-70">Help centre</Link></div>
        </div>
      </footer>
    </main>
  );
}
