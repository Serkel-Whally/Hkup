"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Headset, ShieldCheck, FileText } from "lucide-react";

export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  const isPrivacy = title.toLowerCase().includes("privacy");

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10 bg-black">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="CelluLite Data home" className="text-[22px] font-semibold tracking-[-.055em] text-white sm:text-2xl">CelluLite Data</Link>
          <Link href="/support" aria-label="Contact support" className="grid h-10 w-10 place-items-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"><Headset size={20} /></Link>
        </div>
      </header>

      <div className="mx-auto max-w-[820px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        <button type="button" onClick={goBack} className="inline-flex items-center gap-2 rounded-full text-sm font-medium text-white/60 transition hover:text-white"><ArrowLeft size={16} /> Go back</button>

        <div className="mt-12 text-center sm:mt-16">
          <div className="mx-auto inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-white/45"><ShieldCheck size={14} /> CelluLite Data · Legal</div>
          <h1 className="mt-5 text-[38px] font-normal leading-tight tracking-[-.045em] text-white sm:text-6xl">{title}</h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-white/55 sm:text-base">Please read this information carefully to understand the service and how it handles your information.</p>
        </div>

        <nav aria-label="Legal documents" className="mt-10 flex flex-wrap justify-center gap-3 border-b border-white/15 pb-7 text-sm">
          <Link href="/terms" aria-current={!isPrivacy ? "page" : undefined} className={!isPrivacy ? "rounded-full bg-white px-4 py-2 font-semibold text-black" : "rounded-full border border-white/20 px-4 py-2 text-white/65 transition hover:border-white/50 hover:text-white"}><FileText size={14} className="mr-2 inline" />Terms of Service</Link>
          <Link href="/privacy" aria-current={isPrivacy ? "page" : undefined} className={isPrivacy ? "rounded-full bg-white px-4 py-2 font-semibold text-black" : "rounded-full border border-white/20 px-4 py-2 text-white/65 transition hover:border-white/50 hover:text-white"}><ShieldCheck size={14} className="mr-2 inline" />Privacy Policy</Link>
        </nav>

        <article className="legal-document mx-auto mt-9 max-w-[740px] space-y-8 text-[15px] leading-[1.85] text-white/75 sm:mt-12 sm:text-base [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-white [&_p]:my-4 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-white [&_a]:text-white [&_a]:underline [&_a]:underline-offset-4 [&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
          {children}
        </article>

        <div className="mt-14 border-t border-white/15 pt-7">
          <p className="text-sm text-white/45">Questions about this document?</p>
          <Link href="/support" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-white transition hover:text-white/70">Contact CelluLite support <ArrowUpRight size={16} /></Link>
        </div>
      </div>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} CelluLite Data. All rights reserved.</p>
          <div className="flex gap-5"><Link href="/terms" className="transition hover:text-white">Terms</Link><Link href="/privacy" className="transition hover:text-white">Privacy</Link><Link href="/help-centre" className="transition hover:text-white">Help centre</Link></div>
        </div>
      </footer>
    </main>
  );
}
