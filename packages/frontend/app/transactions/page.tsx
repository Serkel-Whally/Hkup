"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowRight, ReceiptText } from "lucide-react";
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

export default function TransactionsPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    if (!getAuthSession()?.token) {
      router.replace("/login?next=%2Ftransactions");
      return;
    }

    const loadOrders = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
        const response = await fetch(`${apiUrl}/api/orders`, { headers: authHeaders() });
        if (response.status === 401) {
          clearAuthSession();
          router.replace("/login?next=%2Ftransactions");
          return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load transactions");
        setOrders(data.orders || []);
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
    bundle: `${order.bundleSize} Data Bundle`,
    validity: order.validity,
    amount: `GH₵ ${Number(order.amount).toFixed(2)}`,
    datetime: new Intl.DateTimeFormat("en-GH", { dateStyle: "medium", timeStyle: "short" }).format(new Date(order.createdAt)),
    status: getOrderLabel(order),
  })), [orders]);

  const filteredOrders = useMemo(
    () => statusFilter === "ALL" ? orders : orders.filter((order) => getOrderLabel(order).toUpperCase() === statusFilter),
    [orders, statusFilter]
  );

  function exportTransactions() {
    if (!filteredOrders.length) return;
    const columns = ["Order reference", "Date", "Network", "Bundle", "Validity", "Recipient", "Amount (GHS)", "Payment status", "Order status"];
    const rows = filteredOrders.map((order) => [
      order.orderId,
      order.createdAt,
      order.network,
      order.bundleSize,
      order.validity,
      order.recipientPhone,
      Number(order.amount).toFixed(2),
      order.paymentStatus,
      order.orderStatus,
    ]);
    const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\\r\\n");
    const blob = new Blob(["\\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `cellulite-data-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell active="/transactions">
      <main className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-sky-600">Account activity</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Transactions</h1>
            <p className="mt-2 text-sm text-slate-600">Track payments and data bundle orders made on your account.</p>
          </div>
          <Link href="/buy-data" className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
            Buy data <ArrowRight size={16} />
          </Link>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" aria-label="Transaction history">
          {!loading && !error && orders.length > 0 ? (
            <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <label htmlFor="transaction-status" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Filter transactions</label>
                <select id="transaction-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-w-44 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100">
                  <option value="ALL">All transactions</option>
                  <option value="SUCCESSFUL">Successful</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="FAILED">Failed</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>
              <button type="button" onClick={exportTransactions} disabled={!filteredOrders.length} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50">
                <ArrowDownToLine size={16} /> Export CSV
              </button>
            </div>
          ) : null}
          {loading ? (
            <p className="py-12 text-center text-sm text-slate-500" role="status">Loading transactions...</p>
          ) : error ? (
            <p className="py-12 text-center text-sm text-rose-700" role="alert">{error}</p>
          ) : filteredOrders.length ? (
            <ul className="space-y-3">
              {filteredOrders.map((order) => {
                const transaction = transactions.find((item) => item.id === order.orderId);
                if (!transaction) return null;
                return (
                  <TransactionItem
                    key={transaction.id}
                    transaction={transaction}
                    href={`/transactions/${encodeURIComponent(order.orderId)}`}
                  />
                );
              })}
            </ul>
          ) : orders.length ? (
            <p className="py-12 text-center text-sm text-slate-500">No transactions match this filter.</p>
          ) : (
            <div className="py-12 text-center">
              <ReceiptText className="mx-auto text-slate-400" size={32} aria-hidden="true" />
              <h2 className="mt-3 font-semibold text-slate-900">No transactions yet</h2>
              <p className="mt-1 text-sm text-slate-500">Your data purchases will appear here.</p>
            </div>
          )}
        </section>
      </main>
    </DashboardShell>
  );
}
