"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowRight, CheckCircle2, Clock3, ReceiptText, Search, ShoppingBag, XCircle } from "lucide-react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import TransactionItem from "@/app/components/transaction-item";
import { authHeaders, clearAuthSession, getAuthSession } from "@/app/lib/auth";

type Order = {
  orderId: string;
  network: string;
  bundleSize: string;
  validity: string;
  recipientPhone: string;
  amount: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
};

function getOrderLabel(order: Order) {
  if (order.orderStatus === "REFUNDED" || order.paymentStatus === "REFUNDED") return "Refunded";
  if (order.paymentStatus === "FAILED" || ["FAILED", "CANCELLED"].includes(order.orderStatus)) return "Failed";
  if (order.orderStatus === "COMPLETED") return "Successful";
  return "Processing";
}
const money = (value: number) => "GH₵ " + Number(value || 0).toFixed(2);
const dateLabel = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-GH", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

export default function TransactionsPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!getAuthSession()?.token) {
      router.replace("/login?next=%2Ftransactions");
      return;
    }
    const loadOrders = async () => {
      try {
        const response = await fetch("/backend/api/orders", { headers: authHeaders(), cache: "no-store" });
        if (response.status === 401) {
          clearAuthSession();
          router.replace("/login?next=%2Ftransactions");
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load transactions");
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load transactions");
      } finally {
        setLoading(false);
      }
    };
    void loadOrders();
  }, [router]);

  const transactions = useMemo(() => orders.map((order) => ({
    id: order.orderId,
    network: order.network,
    bundle: order.bundleSize + " Data Bundle",
    validity: order.validity,
    amount: money(order.amount),
    datetime: dateLabel(order.createdAt),
    status: getOrderLabel(order),
  })), [orders]);

  const filteredOrders = useMemo(() => orders.filter((order) => {
    const matchesStatus = statusFilter === "ALL" || getOrderLabel(order).toUpperCase() === statusFilter;
    const searchable = [order.orderId, order.network, order.bundleSize, order.recipientPhone].join(" ").toLowerCase();
    return matchesStatus && searchable.includes(query.trim().toLowerCase());
  }), [orders, statusFilter, query]);

  const stats = useMemo(() => ({
    total: orders.length,
    successful: orders.filter((order) => getOrderLabel(order) === "Successful").length,
    processing: orders.filter((order) => getOrderLabel(order) === "Processing").length,
    spent: orders.filter((order) => getOrderLabel(order) === "Successful").reduce((sum, order) => sum + Number(order.amount || 0), 0),
  }), [orders]);

  function exportTransactions() {
    if (!filteredOrders.length) return;
    const columns = ["Order reference", "Date", "Network", "Bundle", "Validity", "Recipient", "Amount (GHS)", "Payment status", "Order status"];
    const rows = filteredOrders.map((order) => [order.orderId, order.createdAt, order.network, order.bundleSize, order.validity, order.recipientPhone, Number(order.amount).toFixed(2), order.paymentStatus, order.orderStatus]);
    const csvCell = (value: unknown) => "\"" + String(value ?? "").replace(/"/g, "\"\"") + "\"";
    const csv = [columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "cellulite-data-transactions-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell active="/transactions">
      <main className="mx-auto w-full max-w-7xl space-y-6 lg:space-y-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">Account activity</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Transactions</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Every data purchase and order update, organized so you can quickly find what you need.</p>
          </div>
          <Link href="/buy-data" className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-sky-700 sm:self-auto">Buy data <ArrowRight size={16} /></Link>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Transaction summary">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500"><span>Total orders</span><ShoppingBag size={17} /></div><p className="mt-3 text-2xl font-bold tabular-nums text-slate-950">{loading ? "—" : stats.total}</p><p className="mt-1 text-xs text-slate-400">All recorded purchases</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-emerald-700"><span>Successful</span><CheckCircle2 size={17} /></div><p className="mt-3 text-2xl font-bold tabular-nums text-slate-950">{loading ? "—" : stats.successful}</p><p className="mt-1 text-xs text-slate-400">Completed data orders</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-amber-700"><span>Processing</span><Clock3 size={17} /></div><p className="mt-3 text-2xl font-bold tabular-nums text-slate-950">{loading ? "—" : stats.processing}</p><p className="mt-1 text-xs text-slate-400">Orders awaiting completion</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-sky-700"><span>Successful spend</span><ReceiptText size={17} /></div><p className="mt-3 text-2xl font-bold tabular-nums text-slate-950">{loading ? "—" : money(stats.spent)}</p><p className="mt-1 text-xs text-slate-400">Total on completed orders</p></div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm" aria-label="Transaction history">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div><h2 className="text-lg font-bold text-slate-900">Transaction history</h2><p className="mt-1 text-sm text-slate-500">{loading ? "Loading your activity..." : "Showing " + filteredOrders.length + " of " + orders.length + " transactions"}</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference, network..." aria-label="Search transactions" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-400 sm:w-64" /></div>
              <select id="transaction-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter transactions by status" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-400"><option value="ALL">All statuses</option><option value="SUCCESSFUL">Successful</option><option value="PROCESSING">Processing</option><option value="FAILED">Failed</option><option value="REFUNDED">Refunded</option></select>
              <button type="button" onClick={exportTransactions} disabled={!filteredOrders.length} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50"><ArrowDownToLine size={16} /> Export CSV</button>
            </div>
          </div>

          {loading ? <p className="py-14 text-center text-sm text-slate-500" role="status">Loading transactions...</p> : error ? <div className="px-5 py-14 text-center"><XCircle className="mx-auto text-rose-500" size={28} /><p className="mt-3 text-sm text-rose-700" role="alert">{error}</p></div> : filteredOrders.length ? (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500"><tr><th className="px-6 py-4">Purchase</th><th className="px-6 py-4">Recipient</th><th className="px-6 py-4">Date</th><th className="px-6 py-4">Amount</th><th className="px-6 py-4">Status</th><th className="px-6 py-4 text-right">Details</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => {
                      const status = getOrderLabel(order);
                      const statusClass = status === "Successful" ? "bg-emerald-50 text-emerald-700" : status === "Failed" ? "bg-rose-50 text-rose-700" : status === "Refunded" ? "bg-violet-50 text-violet-700" : "bg-amber-50 text-amber-700";
                      return <tr key={order.orderId} className="transition hover:bg-slate-50/70"><td className="px-6 py-4"><p className="text-sm font-semibold text-slate-900">{order.network} · {order.bundleSize}</p><p className="mt-1 text-xs text-slate-500">{order.orderId}</p></td><td className="px-6 py-4 text-sm text-slate-600">{order.recipientPhone}</td><td className="px-6 py-4 text-sm text-slate-600">{dateLabel(order.createdAt)}</td><td className="px-6 py-4 text-sm font-bold tabular-nums text-slate-900">{money(order.amount)}</td><td className="px-6 py-4"><span className={"inline-flex rounded-full px-2.5 py-1 text-xs font-semibold " + statusClass}>{status}</span></td><td className="px-6 py-4 text-right"><Link href={"/transactions/" + encodeURIComponent(order.orderId)} className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-800">View <ArrowRight size={14} /></Link></td></tr>;
                    })}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-slate-100 lg:hidden">
                {filteredOrders.map((order) => {
                  const transaction = transactions.find((item) => item.id === order.orderId);
                  if (!transaction) return null;
                  return <li key={transaction.id} className="px-4 py-1 sm:px-5"><TransactionItem transaction={transaction} href={"/transactions/" + encodeURIComponent(order.orderId)} /></li>;
                })}
              </ul>
            </>
          ) : (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><ReceiptText size={22} /></div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">{orders.length ? "No matching transactions" : "No transactions yet"}</h3>
              <p className="mt-1 text-sm text-slate-500">{orders.length ? "Try another search term or status filter." : "Your data purchases will appear here once you place an order."}</p>
              {!orders.length ? <Link href="/buy-data" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-700">Buy your first bundle <ArrowRight size={15} /></Link> : <button type="button" onClick={() => { setQuery(""); setStatusFilter("ALL"); }} className="mt-4 text-sm font-semibold text-sky-700">Clear filters</button>}
            </div>
          )}
        </section>
      </main>
    </DashboardShell>
  );
}
