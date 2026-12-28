"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Clock3, LockKeyhole, Smartphone, Zap, Menu, Bell, Headset, ShieldCheck } from "lucide-react";
import NavigationDrawer from "./components/navigation-drawer";
import { authHeaders, clearAuthSession, getAuthSession } from "./lib/auth";

const networks = [
  { name: "MTN", logo: "/mtn.svg", tone: "bg-[#fff7cc]" },
  { name: "Telecel", logo: "/Telecel_Group.png", tone: "bg-[#ffe8e8]" },
  { name: "AirtelTigo", logo: "/airtel.svg", tone: "bg-[#ffe8f1]" },
];

const benefits = [
  { icon: Zap, title: "Quick checkout", text: "Choose a bundle and complete your order in a few simple steps." },
  { icon: LockKeyhole, title: "Secure payments", text: "Payments are handled through the payment options shown at checkout." },
  { icon: Clock3, title: "Order history", text: "Keep your purchase references and check order progress in one place." },
];

export default function LandingPage() {
  const [authState, setAuthState] = useState<"checking" | "signed-in" | "signed-out">("checking");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    const localSession = getAuthSession();

    // Show the authenticated header immediately when login has saved a session.
    // Do not let a temporary proxy/API error incorrectly switch users to the public header.
    if (localSession) setAuthState("signed-in");

    const refreshUnreadCount = async () => {
      try {
        const response = await fetch("/backend/api/notifications", {
          headers: authHeaders(),
          credentials: "include",
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        if (mounted) setUnreadCount(Number(data.unreadCount) || 0);
      } catch {
        if (mounted) setUnreadCount(0);
      }
    };

    const verifySession = async () => {
      try {
        const response = await fetch("/backend/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (response.ok) {
          if (mounted) setAuthState("signed-in");
          await refreshUnreadCount();
          return;
        }

        // Only a definite authentication rejection should clear a saved session.
        if (response.status === 401 || response.status === 403) {
          clearAuthSession();
          if (mounted) setAuthState("signed-out");
          return;
        }

        // A 404/5xx from the proxy must not make an authenticated user see public navigation.
        if (mounted) setAuthState(localSession ? "signed-in" : "signed-out");
      } catch {
        if (mounted) setAuthState(localSession ? "signed-in" : "signed-out");
      }
    };

    const syncAuthState = () => {
      const currentSession = getAuthSession();
      if (currentSession) {
        setAuthState("signed-in");
        refreshUnreadCount();
      } else {
        setAuthState("signed-out");
        setUnreadCount(0);
      }
    };

    verifySession();
    window.addEventListener("cellulite-auth-changed", syncAuthState);
    window.addEventListener("focus", syncAuthState);
    window.addEventListener("cellulite-notifications-updated", refreshUnreadCount);

    return () => {
      mounted = false;
      window.removeEventListener("cellulite-auth-changed", syncAuthState);
      window.removeEventListener("focus", syncAuthState);
      window.removeEventListener("cellulite-notifications-updated", refreshUnreadCount);
    };
  }, []);

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f9fc] text-[#142238]">
      {authState === "signed-in" ? (
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
          <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open navigation menu" className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50">
              <Menu size={22} />
            </button>
            <Link href="/dashboard" aria-label="Go to dashboard" className="flex min-w-0 items-center justify-center">
              <Image src="/cellulite.png" alt="CelluLite Data" width={150} height={50} priority className="h-auto w-[132px] sm:w-[150px]" />
            </Link>
            <Link href="/notifications" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"} className="relative grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50">
              <Bell size={21} />
              {unreadCount > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white">{unreadCount > 9 ? "9+" : unreadCount}</span> : null}
            </Link>
          </div>
        </header>
      ) : authState === "signed-out" ? (
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 shadow-[0_4px_24px_rgba(15,42,70,.04)] backdrop-blur-xl">
          <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
            <Link href="/" aria-label="CelluLite Data home" className="flex shrink-0 items-center"><Image src="/cellulite.png" alt="CelluLite Data" width={172} height={58} priority className="h-auto w-[148px] sm:w-[172px]" /></Link>
            <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
              <Link href="/" className="text-sm font-extrabold text-[#0879c9]">Home</Link>
              <Link href="/buy-data" className="text-sm font-semibold text-slate-600 transition hover:text-[#0879c9]">Browse bundles</Link>
              <Link href="/about" className="text-sm font-semibold text-slate-600 transition hover:text-[#0879c9]">About us</Link>
              <Link href="/help-centre" className="text-sm font-semibold text-slate-600 transition hover:text-[#0879c9]">Help centre</Link>
            </nav>
            <div className="hidden items-center gap-3 md:flex"><Link href="/login" className="rounded-xl px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100">Sign in</Link><Link href="/signup" className="inline-flex items-center gap-2 rounded-xl bg-[#0879c9] px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-sky-900/15 transition hover:-translate-y-0.5 hover:bg-[#0668ad]">Get started <ArrowUpRight size={16} /></Link></div>
            <details className="group relative md:hidden">
              <summary aria-label="Open navigation menu" className="grid h-11 w-11 cursor-pointer list-none place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm [&::-webkit-details-marker]:hidden"><Menu size={21} /></summary>
              <div className="absolute right-0 top-14 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-900/15"><nav className="grid gap-1" aria-label="Mobile navigation">
                <Link href="/" className="rounded-xl bg-sky-50 px-4 py-3 text-sm font-bold text-[#0879c9]">Home</Link><Link href="/buy-data" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Browse bundles</Link><Link href="/about" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">About us</Link><Link href="/help-centre" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Help centre</Link><div className="my-1 border-t border-slate-100" /><Link href="/login" className="rounded-xl px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Sign in</Link><Link href="/signup" className="rounded-xl bg-[#0879c9] px-4 py-3 text-center text-sm font-extrabold text-white">Create account</Link>
              </nav></div>
            </details>
          </div>
        </header>
      ) : (
        <header className="h-[68px] border-b border-slate-100 bg-white" aria-label="Loading navigation" />
      )}
      {authState === "signed-in" ? <NavigationDrawer open={drawerOpen} activePath="/" onClose={() => setDrawerOpen(false)} /> : null}


      <section className="relative">
        <div className="pointer-events-none absolute -right-40 -top-28 h-[34rem] w-[34rem] rounded-full bg-sky-200/45 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-emerald-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 md:grid-cols-[1.05fr_.95fr] md:py-24">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3.5 py-2 text-xs font-extrabold uppercase tracking-[.12em] text-[#0879c9] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Your data, made simple
            </div>
            <h1 className="text-[2.7rem] font-black leading-[1.08] tracking-[-.045em] text-[#102139] sm:text-6xl">Stay connected.<br /><span className="text-[#0879c9]">On your terms.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">Find data bundles across Ghana’s major networks, send data to someone else, and keep every order within reach.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/buy-data" className="inline-flex items-center gap-3 rounded-2xl bg-[#0879c9] px-6 py-4 text-sm font-extrabold text-white shadow-xl shadow-sky-900/15 transition hover:-translate-y-0.5 hover:bg-[#0668ad]">Explore bundles <ArrowRight size={18} /></Link>
              <Link href="/signup" className="inline-flex items-center rounded-2xl border border-slate-300 bg-white px-6 py-4 text-sm font-extrabold text-slate-700 transition hover:border-sky-300 hover:text-[#0879c9]">Create an account</Link>
            </div>
            <div className="mt-11 border-t border-slate-200 pt-6">
              <p className="mb-4 text-xs font-extrabold uppercase tracking-[.16em] text-slate-400">Choose your network</p>
              <div className="flex flex-wrap gap-3">
                {networks.map((network) => <div key={network.name} className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm"><span className={`grid h-9 w-9 place-items-center rounded-xl ${network.tone}`}><Image src={network.logo} alt="" width={25} height={25} className="h-6 w-6 object-contain" /></span><span className="text-sm font-bold text-slate-700">{network.name}</span></div>)}
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[510px]">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-sky-300/50 via-cyan-100/30 to-emerald-200/60 blur-xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-[#102b49] p-5 shadow-[0_35px_90px_-35px_rgba(15,48,82,.45)] sm:p-7">
              <div className="flex items-center justify-between">
                <div><p className="text-xs font-bold uppercase tracking-[.16em] text-sky-200/70">Bundle preview</p><p className="mt-1 text-lg font-extrabold text-white">A better way to top up</p></div>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-emerald-200">Simple & clear</span>
              </div>
              <div className="mt-7 rounded-[1.5rem] bg-white p-5 text-slate-900 sm:p-6">
                <div className="flex items-center justify-between"><span className="text-sm font-bold text-slate-500">Popular bundles</span><span className="text-xs font-bold text-[#0879c9]">View all</span></div>
                <div className="mt-5 space-y-3">
                  {[{size:"5 GB",validity:"30 days",price:"GH₵ 25.00",tag:"Popular"},{size:"10 GB",validity:"30 days",price:"GH₵ 45.00",tag:"Great value"},{size:"2 GB",validity:"7 days",price:"GH₵ 10.00",tag:"Flexible"}].map((item) => <div key={item.size} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 p-3.5"><div><div className="flex items-center gap-2"><p className="text-lg font-black">{item.size}</p><span className="rounded-full bg-sky-100 px-2 py-1 text-[10px] font-extrabold text-sky-700">{item.tag}</span></div><p className="mt-1 text-xs text-slate-500">{item.validity} validity</p></div><p className="text-sm font-extrabold text-[#0879c9]">{item.price}</p></div>)}
                </div>
                <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800"><Check size={16} /> Review your bundle and recipient before payment</div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[["01","Choose"],["02","Pay"],["03","Track"]].map(([number,label]) => <div key={number} className="rounded-xl bg-white/10 p-3"><p className="text-xs font-black text-cyan-200">{number}</p><p className="mt-1 text-xs font-bold text-white">{label}</p></div>)}
              </div>
            </div>
            <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl sm:flex"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Smartphone size={19} /></span><div><p className="text-xs font-bold text-slate-400">Made for Ghana</p><p className="text-sm font-extrabold text-slate-800">Your network, your choice</p></div></div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-10 sm:px-8 md:grid-cols-3">
          {benefits.map(({icon:Icon,title,text}) => <div key={title} className="flex gap-4 rounded-2xl p-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-50 text-[#0879c9]"><Icon size={21} /></span><div><h2 className="font-extrabold text-slate-900">{title}</h2><p className="mt-1 text-sm leading-6 text-slate-500">{text}</p></div></div>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-20">
        <div className="flex flex-col justify-between gap-6 rounded-[2rem] bg-gradient-to-r from-[#0879c9] to-[#05a88b] p-7 text-white sm:p-10 md:flex-row md:items-center">
          <div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-white/70">Ready when you are</p><h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">Find the bundle that works for you.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/85">Browse current offers and check the details before placing your order.</p></div>
          <Link href="/buy-data" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-[#0879c9] transition hover:bg-sky-50">Browse data bundles <ArrowUpRight size={17} /></Link>
        </div>
      </section>


      <footer className="bg-[#081a2d] text-white">
        <div className="mx-auto max-w-7xl px-5 pb-8 pt-14 sm:px-8 sm:pt-16">
          <div className="grid gap-10 border-b border-white/10 pb-11 sm:grid-cols-2 lg:grid-cols-[1.35fr_.8fr_.9fr_1.1fr] lg:gap-12">
            <div><Link href="/" className="inline-flex rounded-xl bg-white px-3 py-2"><Image src="/cellulite.png" alt="CelluLite Data" width={158} height={54} className="h-auto w-[145px]" /></Link><p className="mt-5 max-w-xs text-sm leading-7 text-slate-300">A simpler way to explore mobile data bundles across Ghana. Stay connected with a bundle that works for you.</p><div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-xs font-bold text-emerald-200"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Made for everyday connection</div></div>
            <div><h2 className="text-sm font-extrabold tracking-wide text-white">Explore</h2><ul className="mt-5 space-y-3 text-sm text-slate-300"><li><Link href="/" className="transition hover:text-sky-300">Home</Link></li><li><Link href="/buy-data" className="transition hover:text-sky-300">Browse bundles</Link></li><li><Link href="/signup" className="transition hover:text-sky-300">Create account</Link></li><li><Link href="/login" className="transition hover:text-sky-300">Sign in</Link></li></ul></div>
            <div><h2 className="text-sm font-extrabold tracking-wide text-white">Help & information</h2><ul className="mt-5 space-y-3 text-sm text-slate-300"><li><Link href="/help-centre" className="transition hover:text-sky-300">Help centre</Link></li><li><Link href="/support" className="transition hover:text-sky-300">Contact support</Link></li><li><Link href="/about" className="transition hover:text-sky-300">About CelluLite</Link></li><li><Link href="/terms" className="transition hover:text-sky-300">Terms of service</Link></li><li><Link href="/privacy" className="transition hover:text-sky-300">Privacy policy</Link></li></ul></div>
            <div><h2 className="text-sm font-extrabold tracking-wide text-white">Here when you need us</h2><p className="mt-5 text-sm leading-6 text-slate-300">Need a hand with an order or your account? Our support page is the best place to start.</p><Link href="/support" className="mt-5 inline-flex items-center gap-2 rounded-xl border border-sky-300/30 bg-sky-400/10 px-4 py-3 text-sm font-bold text-sky-200 transition hover:bg-sky-400/20"><Headset size={17} /> Contact support <ArrowUpRight size={15} /></Link><div className="mt-4 flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={15} className="text-emerald-300" /> Your account security matters</div></div>
          </div>
          <div className="flex flex-col gap-4 pt-7 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between"><p>© {new Date().getFullYear()} CelluLite Data. All rights reserved.</p><div className="flex flex-wrap gap-x-5 gap-y-2"><Link href="/privacy" className="transition hover:text-white">Privacy</Link><Link href="/terms" className="transition hover:text-white">Terms</Link><Link href="/support" className="transition hover:text-white">Support</Link></div></div>
        </div>
      </footer>
    </main>
  );
}