"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { ArrowUpRight, Bell, CheckCircle2, ChevronRight, CircleHelp, CreditCard, LockKeyhole, Mail, Phone, ShieldCheck, UserRound, Wallet } from "lucide-react";
import { authHeaders, getAuthSession, saveAuthSession } from "@/app/lib/auth";

type ProfileUser = { name: string; email: string; phone: string };

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUser>({ name: "Customer", email: "", phone: "" });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name: "Customer", phone: "" });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const response = await fetch(`${apiUrl}/api/auth/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(draft),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.user) throw new Error(data.error || "Unable to save your details.");
      const nextUser = {
        name: data.user.name || "Customer",
        email: data.user.email || user.email,
        phone: data.user.phone || "",
      };
      setUser(nextUser);
      const session = getAuthSession();
      if (session) saveAuthSession({ ...session, user: { ...session.user, ...nextUser } });
      setDraft({ name: nextUser.name, phone: nextUser.phone });
      setEditing(false);
      setFeedback({ type: "success", message: "Your profile details have been updated." });
    } catch (error) {
      setFeedback({ type: "error", message: error instanceof Error ? error.message : "Unable to save your details." });
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const session = getAuthSession();
    if (session?.user) {
      const currentUser = {
        name: session.user.name || "Customer",
        email: session.user.email || "",
        phone: session.user.phone || "",
      };
      setUser(currentUser);
      setDraft({ name: currentUser.name, phone: currentUser.phone });
    }
  }, []);

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "C";

  return (
    <DashboardShell active="/profile">
      <div className="mx-auto max-w-6xl space-y-7 pb-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-sky-600">Your account</p><h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Profile</h1><p className="mt-1 text-sm text-slate-500">Your personal details and account shortcuts.</p></div>
          <Link href="/support" className="inline-flex items-center gap-2 text-sm font-bold text-sky-700 hover:text-sky-800">Need help? <ArrowUpRight size={16} /></Link>
        </div>

        <section className="relative overflow-hidden rounded-[28px] bg-[#102b49] p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
          <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[36px] border-white/5" />
          <div className="pointer-events-none absolute right-20 top-24 h-40 w-40 rounded-full bg-sky-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-[25px] border border-white/15 bg-gradient-to-br from-sky-400 to-cyan-600 text-2xl font-black shadow-lg">{initials}</div>
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="truncate text-2xl font-black">{user.name}</h2><span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200"><CheckCircle2 size={12} /> Active</span></div><p className="mt-1 text-sm text-slate-300">CelluLite Data account</p><p className="mt-2 truncate text-sm text-sky-200">{user.email || "Add an email to your account"}</p></div>
            </div>
            <Link href="/settings" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-[#102b49] transition hover:bg-sky-50">Account settings <ArrowUpRight size={16} /></Link>
          </div>
          <div className="relative mt-8 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Account name</p><p className="mt-1 truncate text-sm font-bold">{user.name}</p></div>
            <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Email address</p><p className="mt-1 truncate text-sm font-bold">{user.email || "Not provided"}</p></div>
            <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Phone number</p><p className="mt-1 text-sm font-bold">{user.phone || "Not provided"}</p></div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
          <div className="space-y-5">
            <Panel title="Personal information" description="Manage the details associated with your account" icon={<UserRound size={18} />}>
              {feedback ? <p role="status" className={`rounded-xl p-3 text-xs ${feedback.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{feedback.message}</p> : null}
              {editing ? (
                <form onSubmit={saveProfile} className="space-y-4">
                  <div><label htmlFor="profile-name" className="mb-1.5 block text-xs font-bold text-slate-600">Full name</label><input id="profile-name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} maxLength={100} required autoComplete="name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" /></div>
                  <div><label htmlFor="profile-phone" className="mb-1.5 block text-xs font-bold text-slate-600">Ghana phone number</label><input id="profile-phone" type="tel" value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} autoComplete="tel" placeholder="0241234567" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100" /><p className="mt-1.5 text-[11px] text-slate-500">Use a Ghana number, or leave it blank.</p></div>
                  <div><label className="mb-1.5 block text-xs font-bold text-slate-600">Email address</label><p className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-sm text-slate-500">{user.email || "Not provided"} <span className="ml-1 text-[10px]">(cannot be changed here)</span></p></div>
                  <div className="flex flex-wrap gap-2"><button type="submit" disabled={saving} className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-sky-700 disabled:opacity-60">{saving ? "Saving..." : "Save changes"}</button><button type="button" disabled={saving} onClick={() => { setDraft({ name: user.name, phone: user.phone }); setEditing(false); setFeedback(null); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button></div>
                </form>
              ) : (
                <>
                  <Detail icon={<UserRound size={17} />} label="Full name" value={user.name} />
                  <Detail icon={<Mail size={17} />} label="Email address" value={user.email || "Not provided"} />
                  <Detail icon={<Phone size={17} />} label="Phone number" value={user.phone || "Not provided"} />
                  <button type="button" onClick={() => { setDraft({ name: user.name, phone: user.phone }); setEditing(true); setFeedback(null); }} className="w-full rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm font-bold text-sky-700 transition hover:bg-sky-100">Edit personal details</button>
                </>
              )}
            </Panel>
            <Panel title="Account protection" description="Keep your sign-in details private" icon={<ShieldCheck size={18} />}>
              <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4"><span className="rounded-xl bg-white p-2 text-emerald-700"><LockKeyhole size={18} /></span><div><p className="text-sm font-extrabold text-emerald-900">Protect your account</p><p className="mt-1 text-xs leading-5 text-emerald-800">Never share your password, one-time passcode, or mobile-money PIN with anyone.</p></div></div>
              <Action href="/settings" icon={<LockKeyhole size={17} />} title="Security settings" description="Review your account settings" />
            </Panel>
          </div>
          <div className="space-y-5">
            <Panel title="Your activity" description="Useful places to manage your account" icon={<CreditCard size={18} />}>
              <Action href="/transactions" icon={<CreditCard size={17} />} title="Transactions" description="Review your data purchases" />
              <Action href="/wallet" icon={<Wallet size={17} />} title="Wallet" description="View your wallet and activity" />
              <Action href="/buy-data" icon={<ArrowUpRight size={17} />} title="Buy data" description="Explore available bundles" />
            </Panel>
            <Panel title="Preferences & settings" description="Customise your account experience" icon={<Bell size={18} />}>
              <Action href="/settings" icon={<LockKeyhole size={17} />} title="Settings" description="Appearance, account and privacy options" />
              <Action href="/support" icon={<CircleHelp size={17} />} title="Help and support" description="Find answers about orders and payments" />
            </Panel>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}

function Panel({ title, description, icon, children }: { title: string; description: string; icon: React.ReactNode; children: React.ReactNode }) {
  return <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-start gap-3"><span className="rounded-xl bg-sky-50 p-2.5 text-sky-700">{icon}</span><div><h2 className="font-extrabold text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-500">{description}</p></div></div><div className="space-y-3">{children}</div></section>;
}

function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><span className="text-slate-400">{icon}</span><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 truncate text-sm font-bold text-slate-800">{value}</p></div></div>;
}

function Action({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return <Link href={href} className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-sky-200 hover:bg-sky-50/60"><span className="rounded-xl bg-slate-100 p-2.5 text-slate-600 transition group-hover:bg-white group-hover:text-sky-700">{icon}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{title}</span><span className="mt-0.5 block text-xs text-slate-500">{description}</span></span><ChevronRight size={17} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-700" /></Link>;
}