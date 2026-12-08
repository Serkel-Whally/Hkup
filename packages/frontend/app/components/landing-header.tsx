"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";

const navigation = [
  { label: "Browse bundles", href: "/buy-data" },
  { label: "About", href: "/about" },
  { label: "Help centre", href: "/support" },
];

export function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-[0_1px_12px_rgba(15,23,42,0.04)] backdrop-blur-xl">
      <div className="mx-auto grid min-h-[72px] max-w-[1280px] grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Link href="/" className="flex w-fit shrink-0 items-center gap-3" aria-label="CelluLite Data home" onClick={() => setMenuOpen(false)}>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#0b8cdb] to-[#075da8] text-xl font-black text-white shadow-md shadow-sky-900/15">C</span>
          <span className="flex flex-col leading-none">
            <span className="text-[17px] font-black tracking-[-.04em] text-[#142238] sm:text-lg">CelluLite <span className="text-[#0879c9]">Data</span></span>
            <span className="mt-1.5 text-[9px] font-bold uppercase tracking-[.17em] text-slate-400">Data made simple</span>
          </span>
        </Link>

        <nav className="hidden items-center justify-center gap-1 lg:flex" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-4 py-2.5 text-[13px] font-semibold text-slate-600 transition-colors hover:bg-sky-50 hover:text-[#0879c9]">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center justify-self-end gap-2 lg:flex">
          <ThemeToggle />
          <Link href="/login" className="rounded-lg px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">Log in</Link>
          <Link href="/signup" className="inline-flex items-center gap-2 rounded-lg bg-[#0879c9] px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-sky-900/15 transition hover:bg-[#0668ad]">
            Get started <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="flex items-center justify-self-end gap-2 lg:hidden">
          <ThemeToggle />
          <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="landing-mobile-menu" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-[#0879c9]">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="landing-mobile-menu" className="border-t border-slate-100 bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden">
          <nav className="mx-auto grid max-w-[1280px] gap-1" aria-label="Mobile navigation">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#0879c9]">
                {item.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              <Link href="/login" onClick={() => setMenuOpen(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-bold text-slate-700">Log in</Link>
              <Link href="/signup" onClick={() => setMenuOpen(false)} className="rounded-xl bg-[#0879c9] px-4 py-3 text-center text-sm font-bold text-white">Get started</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
