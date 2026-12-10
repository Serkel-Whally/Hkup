"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Clock3, LoaderCircle, Plus, Search, WalletCards, XCircle } from "lucide-react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { authHeaders, clearAuthSession, getAuthSession } from "@/app/lib/auth";

type WalletEntry = {
  reference: string;
  amount: number;
  status: "PENDING" | "COMPLETED" | "FAILED";
  createdAt: string;
};
type WalletLedgerEntry = {
  reference: string;
  type: "FUNDING" | "PURCHASE" | "REFUND" | "ADJUSTMENT";
  direction: "CREDIT" | "DEBIT";
  amount: number;
  balanceAfter: number;
  description?: string | null;
  orderId?: string | null;
  createdAt: string;
};

const money = (value: number) => "GH₵ " + Number(value || 0).toFixed(2);
const dateLabel = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-GH", { dateStyle: "medium", timeStyle: "short" }).format(date);
};

export default function WalletPage() {
  const router = useRouter();
  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<WalletEntry[]>([]);
  const [ledger, setLedger] = useState<WalletLedgerEntry[]>([]);
  const [amount, setAmount] = useState("");
  const [query, setQuery] = useState("");
  const [activityFilter, setActivityFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [funding, setFunding] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadWallet = useCallback(async () => {
    try {
      const response = await fetch("/backend/api/wallets", { headers: authHeaders(), cache: "no-store" });
      if (response.status === 401) {
        clearAuthSession();
        router.replace("/login?next=%2Fwallet");
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load wallet");
      setBalance(Number(data.balance || 0));
      setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
      setLedger(Array.isArray(data.ledger) ? data.ledger : []);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load wallet");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getAuthSession()?.token) {
      router.replace("/login?next=%2Fwallet");
      return;
    }
    void loadWallet();
  }, [loadWallet, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (!reference || !getAuthSession()?.token) return;

    let active = true;
    const verifyFunding = async () => {
      setVerifying(true);
      setError("");
      setNotice("Checking your payment with Paystack. Please keep this page open.");
      try {
        const response = await fetch("/backend/api/wallets/fund/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ reference }),
          cache: "no-store",
        });
        const data = await response.json();
        if (!active) return;
        if (response.ok && data.transaction?.status === "COMPLETED") {
          setNotice("Your wallet has been funded successfully.");
          await loadWallet();
        } else if (data.transaction?.status === "PENDING") {
          setNotice("Your payment is still processing. Your wallet will update after Paystack confirms it.");
          await loadWallet();
        } else {
          throw new Error(data.error || "We could not confirm this payment. Your wallet has not been credited.");
        }
      } catch (verifyError) {
        if (active) {
          setNotice("");
          setError(verifyError instanceof Error ? verifyError.message : "Unable to verify wallet funding");
          await loadWallet();
        }
      } finally {
        if (active) {
          setVerifying(false);
          window.history.replaceState({}, "", "/wallet");
        }
      }
    };
    void verifyFunding();
    return () => { active = false; };
  }, [loadWallet]);

  const handleFunding = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || Math.round(numericAmount * 100) !== numericAmount * 100) {
      setError("Enter a valid amount with up to two decimal places.");
      return;
    }
    setFunding(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/backend/api/wallets/fund/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ amount: numericAmount }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to start wallet funding");
      if (!data.authorizationUrl || !data.reference) throw new Error("Paystack did not return a valid checkout session");
      window.location.assign(data.authorizationUrl);
    } catch (fundingError) {
      setError(fundingError instanceof Error ? fundingError.message : "Unable to start wallet funding");
      setFunding(false);
    }
  };

  const totals = useMemo(() => ledger.reduce((result, entry) => {
    if (entry.direction === "CREDIT") result.incoming += Number(entry.amount || 0);
    else result.outgoing += Number(entry.amount || 0);
    return result;
  }, { incoming: 0, outgoing: 0 }), [ledger]);

  const visibleLedger = useMemo(() => ledger.filter((entry) => {
    const searchable = [entry.description || entry.type, entry.reference, entry.orderId || ""].join(" ").toLowerCase();
    const directionMatches = activityFilter === "ALL" || entry.direction === activityFilter;
    return directionMatches && searchable.includes(query.trim().toLowerCase());
  }), [ledger, activityFilter, query]);

  const pendingFunding = transactions.filter((item) => item.status === "PENDING");
  const failedFunding = transactions.filter((item) => item.status === "FAILED");

  return (
    <DashboardShell active="/wallet">
      <main className="mx-auto w-full max-w-7xl space-y-6 lg:space-y-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky-600">Your money</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Wallet</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Manage your balance, add funds and keep track of every wallet movement.</p>
          </div>
          <a href="/transactions" className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-200 hover:text-sky-700 sm:self-auto">View purchase history <ArrowUpRight size={16} /></a>
        </header>

        {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{error}</p> : null}
        {notice ? <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800" role="status">{notice}</p> : null}

        <section className="grid gap-5 xl:grid-cols-[1.12fr_0.88fr]">
          <div className="relative isolate flex min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
            <div className="absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-sky-500/30 blur-3xl" />
            <div className="absolute -bottom-32 left-1/3 -z-10 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-300"><WalletCards size={18} /> Available balance</div>
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-200">CelluLite wallet</span>
              </div>
              <p className="mt-7 text-4xl font-bold tracking-tight sm:text-5xl">{loading ? "••••••" : balance === null ? "Unavailable" : money(balance)}</p>
              <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">Your spendable balance for quick and convenient data purchases.</p>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#add-funds" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-sky-50"><Plus size={17} /> Add funds</a>
              <span className="text-xs text-slate-400">Secure checkout powered by Paystack</span>
            </div>
          </div>

          <form id="add-funds" onSubmit={handleFunding} className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700"><ArrowDownLeft size={20} /></div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">Add money to wallet</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">Choose how much to add. You will review and authorize the payment securely on Paystack.</p>
            </div>
            <div className="mt-6">
              <label htmlFor="funding-amount" className="mb-2 block text-sm font-semibold text-slate-700">Amount (GHS)</label>
              <div className="flex items-center rounded-xl border border-slate-200 px-4 transition focus-within:border-sky-400 focus-within:ring-4 focus-within:ring-sky-50">
                <span className="text-sm font-semibold text-slate-400">GH₵</span>
                <input id="funding-amount" type="number" min="0.01" step="0.01" inputMode="decimal" required value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full border-0 bg-transparent px-3 py-3.5 text-base font-semibold text-slate-900 outline-none ring-0 placeholder:font-normal placeholder:text-slate-400 focus:ring-0" placeholder="0.00" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[20, 50, 100, 200].map((value) => <button key={value} type="button" onClick={() => setAmount(String(value))} className={"rounded-lg border px-3 py-1.5 text-xs font-semibold transition " + (amount === String(value) ? "border-sky-300 bg-sky-50 text-sky-700" : "border-slate-200 text-slate-600 hover:border-sky-200")}>GH₵ {value}</button>)}
              </div>
            </div>
            <button type="submit" disabled={funding || verifying || !amount || Number(amount) <= 0} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300">
              {funding ? <LoaderCircle size={17} className="animate-spin" /> : <Plus size={17} />}
              {funding ? "Preparing secure checkout..." : "Continue to Paystack"}
            </button>
            <p className="mt-3 text-center text-xs text-slate-400">Your wallet is credited only after payment verification.</p>
          </form>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Wallet summary">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Wallet entries</p><p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{loading ? "—" : ledger.length}</p><p className="mt-1 text-xs text-slate-400">Recent recorded movements</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700"><ArrowDownLeft size={14} /> Total credited</div><p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{loading ? "—" : money(totals.incoming)}</p><p className="mt-1 text-xs text-slate-400">Credits in the displayed ledger</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-700"><ArrowUpRight size={14} /> Total debited</div><p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{loading ? "—" : money(totals.outgoing)}</p><p className="mt-1 text-xs text-slate-400">Spending in the displayed ledger</p></div>
        </section>

        {(pendingFunding.length > 0 || failedFunding.length > 0) ? (
          <section className="grid gap-3 sm:grid-cols-2" aria-label="Funding status">
            {pendingFunding.length > 0 ? <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4"><Clock3 size={18} className="mt-0.5 shrink-0 text-amber-700" /><div><p className="text-sm font-semibold text-amber-900">{pendingFunding.length} funding {pendingFunding.length === 1 ? "payment is" : "payments are"} pending</p><p className="mt-1 text-xs leading-5 text-amber-800">Pending payments are not included in your available balance until Paystack confirms them.</p></div></div> : null}
            {failedFunding.length > 0 ? <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"><XCircle size={18} className="mt-0.5 shrink-0 text-rose-700" /><div><p className="text-sm font-semibold text-rose-900">{failedFunding.length} unsuccessful {failedFunding.length === 1 ? "funding attempt" : "funding attempts"}</p><p className="mt-1 text-xs leading-5 text-rose-800">These attempts did not add money to your wallet. Check their status before trying again.</p></div></div> : null}
          </section>
        ) : null}

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div><h2 className="text-lg font-bold text-slate-900">Wallet activity</h2><p className="mt-1 text-sm text-slate-500">A record of funds added, data purchases, refunds and adjustments.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search activity" aria-label="Search wallet activity" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-400 sm:w-56" /></div>
              <select aria-label="Filter wallet activity" value={activityFilter} onChange={(event) => setActivityFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-400"><option value="ALL">All activity</option><option value="CREDIT">Money in</option><option value="DEBIT">Money out</option></select>
            </div>
          </div>
          {loading ? <p className="py-12 text-center text-sm text-slate-500" role="status">Loading wallet activity...</p> : visibleLedger.length > 0 || transactions.some((item) => item.status !== "COMPLETED") ? (
            <ul className="divide-y divide-slate-100">
              {visibleLedger.map((entry) => (
                <li key={entry.reference} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (entry.direction === "CREDIT" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600")}>{entry.direction === "CREDIT" ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</div>
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{entry.description || (entry.type === "PURCHASE" ? "Data bundle purchase" : entry.type === "FUNDING" ? "Wallet funding" : entry.type)}</p><p className="mt-1 text-xs text-slate-500">{dateLabel(entry.createdAt)} <span className="px-1">·</span> <span className="break-all">{entry.orderId || entry.reference}</span></p></div>
                  </div>
                  <div className="pl-[52px] text-left sm:pl-0 sm:text-right"><p className={"text-sm font-bold tabular-nums " + (entry.direction === "CREDIT" ? "text-emerald-700" : "text-slate-900")}>{entry.direction === "CREDIT" ? "+" : "−"}{money(entry.amount)}</p><p className="mt-1 text-xs text-slate-400">Balance after: {money(entry.balanceAfter)}</p></div>
                </li>
              ))}
              {transactions.filter((item) => item.status !== "COMPLETED").map((item) => (
                <li key={item.reference} className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <div className="min-w-0"><p className="text-sm font-semibold text-slate-900">Wallet funding attempt</p><p className="mt-1 break-all text-xs text-slate-500">{dateLabel(item.createdAt)} · {item.reference}</p></div>
                  <div className="shrink-0 text-right"><p className="text-sm font-semibold text-slate-900">{money(item.amount)}</p><p className={"mt-1 text-xs font-semibold " + (item.status === "FAILED" ? "text-rose-600" : "text-amber-600")}>{item.status}</p></div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><WalletCards size={22} /></div>
              <h3 className="mt-4 text-sm font-bold text-slate-900">{query || activityFilter !== "ALL" ? "No matching activity" : "No wallet activity yet"}</h3>
              <p className="mt-1 text-sm text-slate-500">{query || activityFilter !== "ALL" ? "Try another search or filter." : "When you add funds or make a wallet purchase, it will appear here."}</p>
            </div>
          )}
          {!loading && ledger.length > 0 ? <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">Showing the latest {ledger.length} wallet ledger entries.</p> : null}
        </section>
      </main>
    </DashboardShell>
  );
}
