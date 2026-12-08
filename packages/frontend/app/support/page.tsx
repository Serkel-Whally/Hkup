"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "../components/dashboard-shell";
import { authHeaders, getAuthSession } from "../lib/auth";
import { ArrowRight, BadgeHelp, Clock3, Headset, LockKeyhole, MessageCircle, PackageCheck, Send, ShieldCheck, Wifi, CircleDollarSign } from "lucide-react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");
type TicketMessage = { _id?: string; senderRole: "customer" | "admin"; senderName?: string; body: string; createdAt: string };
type Ticket = { _id?: string; id: string; ticketNumber: string; subject: string; category: string; status: string; orderId?: string; messages: TicketMessage[]; lastMessageAt: string; createdAt: string };
const statusLabel: Record<string, string> = { open: "Open", in_progress: "In progress", waiting_customer: "Awaiting your reply", resolved: "Resolved", closed: "Closed" };
const topics = [
  { icon: PackageCheck, title: "Orders & delivery", description: "Track an order and check delivery progress.", href: "/transactions" },
  { icon: CircleDollarSign, title: "Payments & wallet", description: "Review payment records and wallet activity.", href: "/wallet" },
  { icon: Wifi, title: "Buying data", description: "Choose a network, bundle and recipient number.", href: "/buy-data" },
];

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("order");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTickets = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`${API}/api/support`, { headers: authHeaders() });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Unable to load your support requests.");
      setTickets(data.tickets || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load support requests."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const authenticated = Boolean(getAuthSession()?.token);
    setIsAuthenticated(authenticated);
    if (authenticated) loadTickets();
    else setLoading(false);
  }, [loadTickets]);

  async function submitTicket(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`${API}/api/support`, { method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify({ subject, category, orderId, message }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Unable to submit your request.");
      setSubject(""); setCategory("order"); setOrderId(""); setMessage("");
      setSelected(data.ticket.id); setNotice("Your support request has been submitted.");
      await loadTickets();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to submit your request."); }
    finally { setBusy(false); }
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault(); if (!selected || !reply.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`${API}/api/support/${encodeURIComponent(selected)}/messages`, { method: "POST", headers: { "Content-Type": "application/json", ...authHeaders() }, body: JSON.stringify({ message: reply }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Unable to send your reply.");
      setReply(""); setNotice("Your reply has been sent."); await loadTickets();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to send your reply."); }
    finally { setBusy(false); }
  }

  const activeTicket = tickets.find(ticket => ticket.id === selected);
  return (
    <DashboardShell active="/support" publicMode={!isAuthenticated}>
      <div className="mx-auto max-w-6xl space-y-7 pb-10">
        <section className="relative overflow-hidden rounded-[30px] bg-[#102b49] px-6 py-8 text-white sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border-[36px] border-white/5" />
          <div className="relative max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-cyan-100"><Headset size={14} /> CELLULITE DATA HELP CENTRE</div>
            <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">How can we help you?</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Browse help topics or send our team a support request. You can follow replies and updates here.</p>
            <a href="#new-request" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-extrabold text-[#102b49] transition hover:bg-cyan-300">Contact support <ArrowRight size={17} /></a>
          </div>
        </section>

        <section>
          <div className="mb-4"><p className="text-xs font-extrabold uppercase tracking-[.15em] text-sky-700">Browse help topics</p><h2 className="mt-1 text-xl font-black text-slate-900">Find help quickly</h2></div>
          <div className="grid gap-3 sm:grid-cols-3">
            {topics.map(({ icon: Icon, title, description, href }) => <Link key={title} href={href} className="group flex min-h-32 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-700"><Icon size={21} /></span><span><span className="block font-extrabold text-slate-900">{title}</span><span className="mt-2 block text-sm leading-6 text-slate-500">{description}</span></span></Link>)}
          </div>
        </section>

        <section id="new-request" className="grid gap-5 lg:grid-cols-[1fr_.9fr]">
          {isAuthenticated ? <form onSubmit={submitTicket} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-sky-700">Get personal assistance</p><h2 className="mt-1 text-xl font-black text-slate-900">Send a support request</h2><p className="mt-1 text-sm text-slate-500">Include the order reference where relevant. Never share PINs, passwords or one-time codes.</p></div>
            <div><label htmlFor="ticket-subject" className="mb-1.5 block text-sm font-semibold text-slate-700">Subject</label><input id="ticket-subject" required minLength={4} maxLength={140} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Briefly describe the issue" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-50"/></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="ticket-category" className="mb-1.5 block text-sm font-semibold text-slate-700">What is this about?</label><select id="ticket-category" value={category} onChange={e=>setCategory(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option value="order">Order</option><option value="payment">Payment</option><option value="delivery">Data delivery</option><option value="account">Account</option><option value="other">Other</option></select></div>
              <div><label htmlFor="ticket-order" className="mb-1.5 block text-sm font-semibold text-slate-700">Order reference <span className="font-normal text-slate-400">(optional)</span></label><input id="ticket-order" value={orderId} onChange={e=>setOrderId(e.target.value)} maxLength={80} placeholder="e.g. order reference" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-sky-400"/></div>
            </div>
            <div><label htmlFor="ticket-message" className="mb-1.5 block text-sm font-semibold text-slate-700">How can we help?</label><textarea id="ticket-message" required minLength={10} maxLength={5000} rows={5} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Tell us what happened and what you have tried…" className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-50"/></div>
            {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            {notice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
            <button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-[#102b49] px-5 py-3 text-sm font-bold text-white transition hover:bg-sky-900 disabled:opacity-60"><Send size={16}/>{busy ? "Sending…" : "Submit request"}</button>
          </form> : <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><p className="text-xs font-extrabold uppercase tracking-[.15em] text-sky-700">Personal assistance</p><h2 className="mt-2 text-xl font-black text-slate-900">Contact our support team</h2><p className="mt-2 text-sm leading-6 text-slate-500">Sign in to submit a support request, follow replies and manage your support history. You can browse the help topics and FAQs without an account.</p><Link href="/login?next=%2Fsupport" className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-[#102b49] px-5 py-3 text-sm font-bold text-white transition hover:bg-sky-900">Log in to contact support <ArrowRight size={16}/></Link><Link href="/signup" className="mt-3 text-sm font-bold text-sky-700 hover:underline">Create an account</Link></div>}
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><div className="flex items-center gap-3 text-emerald-800"><ShieldCheck size={20}/><h2 className="font-extrabold">Keep your account safe</h2></div><p className="mt-3 text-sm leading-6 text-emerald-900/80">Our support team will never need your mobile-money PIN, password, one-time passcode or full card details.</p><div className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-800"><LockKeyhole size={14}/> Keep private details private</div></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><Clock3 size={19} className="text-sky-700"/><h2 className="font-extrabold text-slate-900">What happens next?</h2></div><p className="mt-2 text-sm leading-6 text-slate-500">Your request receives a reference number. Our team can reply in the same thread, and you can follow its status from this page.</p></div>
          </div>
        </section>

        {isAuthenticated && <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-sky-700">Your support history</p><h2 className="mt-1 text-xl font-black text-slate-900">My requests</h2></div><button onClick={loadTickets} className="text-sm font-bold text-sky-700 hover:text-sky-900">Refresh</button></div>
          {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading your requests…</p> : tickets.length === 0 ? <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center"><MessageCircle className="mx-auto text-slate-300" size={26}/><p className="mt-2 text-sm font-semibold text-slate-700">No support requests yet</p><p className="mt-1 text-xs text-slate-500">Requests you submit will appear here.</p></div> : <div className="space-y-3">{tickets.map(ticket=><button key={ticket.id} onClick={()=>setSelected(selected===ticket.id?"":ticket.id)} className="w-full rounded-xl border border-slate-200 p-4 text-left transition hover:border-sky-200 hover:bg-sky-50/40"><span className="flex flex-wrap items-center justify-between gap-2"><span className="font-bold text-slate-900">{ticket.subject}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ticket.status==="resolved"||ticket.status==="closed"?"bg-emerald-50 text-emerald-700":"bg-sky-50 text-sky-700"}`}>{statusLabel[ticket.status] || ticket.status}</span></span><span className="mt-1 block text-xs text-slate-500">{ticket.ticketNumber} · {ticket.messages.length} messages · Updated {new Date(ticket.lastMessageAt).toLocaleString("en-GH")}</span></button>)}</div>}
          {activeTicket && <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/40 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold text-sky-700">{activeTicket.ticketNumber}</p><h3 className="mt-1 font-extrabold text-slate-900">{activeTicket.subject}</h3></div><button onClick={()=>setSelected("")} className="text-xs font-bold text-slate-500">Close view</button></div><div className="mt-4 space-y-3">{activeTicket.messages.map((item,index)=><div key={item._id || index} className={`max-w-[92%] rounded-xl p-4 ${item.senderRole==="admin"?"bg-white border border-slate-200":"ml-auto bg-[#102b49] text-white"}`}><p className={`mb-1 text-[11px] font-bold ${item.senderRole==="admin"?"text-sky-700":"text-cyan-200"}`}>{item.senderRole==="admin"?"CelluLite Support":"You"} · {new Date(item.createdAt).toLocaleString("en-GH")}</p><p className="whitespace-pre-wrap text-sm leading-6">{item.body}</p></div>)}</div>{!["resolved","closed"].includes(activeTicket.status) && <form onSubmit={sendReply} className="mt-4 flex flex-col gap-2 sm:flex-row"><input value={reply} onChange={e=>setReply(e.target.value)} required minLength={2} maxLength={5000} placeholder="Write a reply…" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"/><button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"><Send size={15}/> Reply</button></form>}<p className="mt-3 text-xs text-slate-500">If this request is resolved or closed, submit a new request to continue getting help.</p></div>}
        </section>}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="mb-4 flex items-center gap-3"><BadgeHelp className="text-sky-700" size={21}/><div><h2 className="font-extrabold text-slate-900">Frequently asked questions</h2><p className="text-sm text-slate-500">A few quick answers before you contact us.</p></div></div><div className="divide-y divide-slate-100">{[
          ["My payment is successful, but my data has not arrived yet.","Open the order in Transactions and check its delivery status. A successful payment and a completed delivery are separate steps. Avoid paying for the same order again while delivery is processing."],
          ["What should I do if a payment is still pending?","Allow the payment provider to confirm the transaction, then refresh the order details. Do not start another payment while the original payment outcome is uncertain."],
          ["Will a failed order automatically refund my payment?","A failed delivery does not by itself confirm a refund. Check the payment and refund status shown on the order, and open a support request if you need an investigation."],
        ].map(([question,answer])=><details key={question} className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-900">{question}<span className="text-xl text-sky-700 transition group-open:rotate-45">+</span></summary><p className="mt-3 pr-6 text-sm leading-6 text-slate-600">{answer}</p></details>)}</div></section>
      </div>
    </DashboardShell>
  );
}
