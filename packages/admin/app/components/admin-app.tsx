"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowDownToLine, ArrowLeftRight, Boxes, CheckCircle2, MessageCircle,
  CircleAlert, CircleDollarSign, LayoutDashboard, LogOut, WalletCards,
  Menu, RefreshCw, Search, ShieldCheck, Signal, Users,
  X
} from "lucide-react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");
type User = { id: string; name?: string; email: string; roles: string[]; adminPermissions?: string[] };
type AdminUser = { _id: string; name?: string; email: string; roles: string[]; adminPermissions: string[] };
type Overview = { orders: { totalOrders: number; paidOrders: number; processingOrders: number; completedOrders: number; failedOrders: number; paidVolume: number }; customers: number; activeBundles: number; currency: string };
type WalletAdjustmentRecord = { _id: string; adjustmentReference: string; userId?: { name?: string; email?: string } | string; direction: 'CREDIT' | 'DEBIT'; amountPesewas: number; currency: string; reason: string; status: string; requestedBy?: { _id?: string; name?: string; email?: string } | string; approvedBy?: { name?: string; email?: string } | string; requestedAt: string; rejectionReason?: string };
type SecurityAlertRecord = { _id: string; fingerprint: string; type: string; severity: string; title: string; description: string; entityType: string; entityId?: string; active: boolean; firstSeenAt: string; lastSeenAt: string };
type WalletDiscrepancy = { userId: string; balancePesewas: number; ledgerBalancePesewas: number; differencePesewas: number; issue: string };
type ReconciliationFinding = { reference?: string; orderId?: string; amount: number };
type ReconciliationData = { generatedAt: string; walletAccountsChecked: number; walletDiscrepanciesOnFirstPage: number; stalePendingPayments: Array<{ reference: string; amount: number; createdAt: string }>; completedFundingMissingLedger: Array<{ reference: string; amount: number }>; unresolvedPaystackRefunds: Array<{ refundReference: string; status: string; orderId: string }>; paidOrdersMissingPaymentRecord: Array<{ orderId: string; amount: number }> };
type RefundRecord = {
  _id: string; refundReference: string; orderId: string; userId?: { name?: string; email?: string } | string;
  amountPesewas: number; currency: string; method: "PAYSTACK" | "WALLET"; status: string; reason: string;
  requestedBy?: { name?: string; email?: string } | string; approvedBy?: { name?: string; email?: string } | string;
  paystackStatus?: string | null; failureReason?: string | null; requestedAt: string; completedAt?: string | null;
};
type WalletRecord = { customer: Customer; balance: number; currency: string; updatedAt?: string | null };
type WalletLedgerEntry = { reference: string; type: string; direction: string; amount: number; balanceAfter: number; orderId?: string | null; description?: string | null; createdAt: string };
type WalletDetail = { customer: Customer; balance: number; currency: string; entries: WalletLedgerEntry[] };
type PaymentRecord = { _id: string; reference: string; purpose: 'ORDER_PAYMENT' | 'WALLET_FUNDING'; orderId?: string | null; amount: number; currency: string; status: string; provider: string; channel?: string | null; providerPaymentId?: string | null; failureReason?: string | null; createdAt: string; verifiedAt?: string | null; customer?: { name?: string; email?: string; phone?: string } | null };
type Order = { orderId: string; userId?: { name?: string; email?: string } | string; fulfillmentProvider?: string; network: string; bundleSize: string; recipientPhone: string; amount: number; paymentStatus: string; orderStatus: string; fulfillmentStatus?: string; createdAt: string; failureReason?: string };
type Bundle = { bundleId: string; network: string; size: string; validity: string; price: number; provider?: string; active: boolean; isPopular: boolean };
type Provider = { provider: string; ok: boolean; balance?: number | null; currency?: string; error?: string };
type Customer = { _id: string; name?: string; email: string; phone?: string; createdAt: string; roles: string[] };
type CustomerDetail = { customer: Customer; summary: { totalOrders: number; paidOrders: number; totalPaid: number; totalRefunded: number }; recentOrders: Order[] };
type AuditLog = { _id: string; actorEmail: string; action: string; entityType: string; entityId: string; details?: Record<string, unknown>; createdAt: string };
type OrderDetail = { orderId: string; amount: number; paymentStatus: string; orderStatus: string; fulfillmentStatus?: string; network?: string; bundleSize?: string; validity?: string; recipientPhone?: string; createdAt: string; paidAt?: string | null; completedAt?: string | null; refundedAt?: string | null; paymentMethod?: string; paymentProvider?: string; providerReference?: string; providerPaymentId?: string; fulfillmentProvider?: string; failureReason?: string; customer?: { name?: string; email?: string; phone?: string } | null };
type SupportTicket = { _id: string; ticketNumber: string; subject: string; category: string; status: string; orderId?: string; messages: Array<{ _id?: string; senderRole: "customer" | "admin"; senderName?: string; body: string; createdAt: string }>; createdAt: string; lastMessageAt: string; customer?: { name?: string; email?: string; phone?: string } | null };
type FinancialReport = { currency: string; totals: { paidCount: number; refundedCount: number; grossCollected: number; refunds: number; netCollected: number }; daily: Array<{ date: string; paidCount: number; refundedCount: number; grossCollected: number; refunds: number; netCollected: number }>; note: string };

const money = (amount: number) => new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" }).format(Number(amount || 0));
const date = (value: string) => value ? new Intl.DateTimeFormat("en-GH", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";

export default function AdminApp({ initialSection = "overview", orderId = "" }: { initialSection?: string; orderId?: string }) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [error, setError] = useState("");
  const [section, setSection] = useState(initialSection);
  useEffect(() => { setSection(initialSection); }, [initialSection]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [wallets, setWallets] = useState<WalletRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [walletAdjustments, setWalletAdjustments] = useState<WalletAdjustmentRecord[]>([]);
  const [securityAlerts, setSecurityAlerts] = useState<SecurityAlertRecord[]>([]);
  const [reconciliation, setReconciliation] = useState<ReconciliationData | null>(null);
  const [walletDiscrepancies, setWalletDiscrepancies] = useState<WalletDiscrepancy[]>([]);
  const [walletReconPage, setWalletReconPage] = useState(1);
  const [walletReconPages, setWalletReconPages] = useState(1);
  const [walletReconTotal, setWalletReconTotal] = useState(0);
  const [walletReconChecked, setWalletReconChecked] = useState(0);
  const [adjustmentCustomerId, setAdjustmentCustomerId] = useState("");
  const [adjustmentDirection, setAdjustmentDirection] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [permissionCatalog, setPermissionCatalog] = useState<string[]>([]);
  const [permissionDrafts, setPermissionDrafts] = useState<Record<string, string[]>>({});
  const [refundOrderId, setRefundOrderId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundFilter, setRefundFilter] = useState("");
  const [walletDetail, setWalletDetail] = useState<WalletDetail | null>(null);
  const [walletPage, setWalletPage] = useState(1);
  const [walletPages, setWalletPages] = useState(1);
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentPages, setPaymentPages] = useState(1);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [paymentPurposeFilter, setPaymentPurposeFilter] = useState('');
  const [orderDetail, setOrderDetail] = useState<OrderDetail | null>(null);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerDetail, setCustomerDetail] = useState<CustomerDetail | null>(null);
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [supportTicket, setSupportTicket] = useState<SupportTicket | null>(null);
  const [supportReply, setSupportReply] = useState("");
  const [supportStatusFilter, setSupportStatusFilter] = useState("");
  const [auditPage, setAuditPage] = useState(1);
  const [auditPages, setAuditPages] = useState(1);
  const [reportFrom, setReportFrom] = useState(() => new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10));
  const [reportTo, setReportTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [refreshKey, setRefreshKey] = useState(0);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState("");
  const [bundleForm, setBundleForm] = useState({ network: "MTN", size: "", validity: "30 Days", price: "", providerCost: "", isPopular: false });
  const [mappingForm, setMappingForm] = useState({ bundleId: "", provider: "DATAMINES", dataMinesProductId: "", techlinkProductName: "" });

  const headers = useMemo(() => ({ "Content-Type": "application/json", Authorization: `Bearer ${token}` }), [token]);

  const signOut = useCallback(() => {
    localStorage.removeItem("cellulite-admin-token");
    setToken(""); setUser(null); setOverview(null); setOrders([]); setBundles([]);
  }, []);

  const api = useCallback(async (path: string, init: RequestInit = {}) => {
    const response = await fetch(`${API}${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) { signOut(); throw new Error("Your session expired. Please sign in again."); }
    if (!response.ok) throw new Error(data.error || "The request could not be completed.");
    return data;
  }, [headers, signOut]);

  const verifySession = useCallback(async (value: string) => {
    const response = await fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${value}` } });
    const data = await response.json().catch(() => ({}));
    const isAdmin = Array.isArray(data.user?.roles) && data.user.roles.includes("Admin");
    const hasFinanceAccess = Array.isArray(data.user?.adminPermissions) && data.user.adminPermissions.length > 0;
    if (!response.ok || (!isAdmin && !hasFinanceAccess)) {
      localStorage.removeItem("cellulite-admin-token");
      throw new Error(response.ok ? "This account does not have administrator access." : "Unable to verify administrator session.");
    }
    setUser(data.user); setToken(value);
    if (!isAdmin) {
      const permissions = data.user.adminPermissions || [];
      const destination = permissions.includes("finance:read") ? "refunds"
        : permissions.includes("finance:reconcile") ? "reconciliation"
        : permissions.includes("security:read") ? "security" : "adjustments";
      setSection(destination); router.replace("/" + destination);
    }
  }, [router]);

  useEffect(() => {
    const saved = localStorage.getItem("cellulite-admin-token");
    if (saved) verifySession(saved).catch((e) => setError(e.message));
  }, [verifySession]);

  useEffect(() => {
    if (!token || !user) return;
    let cancelled = false;
    setBusy(true); setError("");
    const load = async () => {
      try {
        if (section === "overview") {
          const data = await api("/api/admin/overview");
          if (!cancelled) setOverview(data);
        } else if (section === "order-detail" && orderId) {
          const data = await api(`/api/admin/orders/${encodeURIComponent(orderId)}`);
          if (!cancelled) setOrderDetail(data.order || null);
        } else if (section === "orders") {
          const params = new URLSearchParams({ page: "1", limit: "50" });
          if (status) params.set("status", status);
          if (query.trim()) params.set("q", query.trim());
          const data = await api(`/api/admin/orders?${params.toString()}`);
          if (!cancelled) setOrders(data.orders || []);
        } else if (section === "payments") {
          const params = new URLSearchParams({ page: String(paymentPage), limit: "50" });
          if (paymentStatusFilter) params.set("status", paymentStatusFilter);
          if (paymentPurposeFilter) params.set("purpose", paymentPurposeFilter);
          if (query.trim()) params.set("q", query.trim());
          const data = await api(`/api/admin/payments?${params.toString()}`);
          if (!cancelled) { setPayments(data.payments || []); setPaymentPages(Math.max(1, data.pagination?.pages || 1)); }
        } else if (section === "access") {
          const data = await api("/api/admin/administrators" + (query.trim() ? "?q=" + encodeURIComponent(query.trim()) : ""));
          if (!cancelled) { setAdminUsers(data.administrators || []); setPermissionCatalog(data.permissionCatalog || []); }
        } else if (section === "adjustments") {
          const [adjustmentData, customerData] = await Promise.all([
            api("/api/admin/finance/wallet-adjustments"),
            api("/api/admin/finance/wallet-adjustments/customers" + (query.trim() ? "?q=" + encodeURIComponent(query.trim()) : "")),
          ]);
          if (!cancelled) { setWalletAdjustments(adjustmentData.adjustments || []); setCustomers(customerData.customers || []); }
        } else if (section === "reconciliation") {
          const [summaryData, walletData] = await Promise.all([
            api("/api/admin/finance/reconciliation/summary"),
            api("/api/admin/finance/reconciliation/wallets?page=" + walletReconPage + "&limit=200"),
          ]);
          if (!cancelled) { setReconciliation(summaryData); setWalletDiscrepancies(walletData.discrepancies || []); setWalletReconPages(Math.max(1, walletData.pages || 1)); setWalletReconTotal(walletData.totalAccounts || 0); setWalletReconChecked(walletData.checked || 0); }
        } else if (section === "security") {
          const data = await api("/api/admin/finance/security/alerts");
          if (!cancelled) setSecurityAlerts(data.alerts || []);
        } else if (section === "refunds") {
          const params = new URLSearchParams({ page: "1", limit: "50" });
          if (refundFilter) params.set("status", refundFilter);
          const data = await api("/api/admin/finance/refunds?" + params.toString());
          if (!cancelled) setRefunds(data.refunds || []);
        } else if (section === "wallets") {
          const params = new URLSearchParams({ page: String(walletPage), limit: "50" });
          if (query.trim()) params.set("q", query.trim());
          const data = await api(`/api/admin/wallets?${params.toString()}`);
          if (!cancelled) { setWallets(data.wallets || []); setWalletPages(Math.max(1, data.pagination?.pages || 1)); }
        } else if (section === "bundles") {
          const data = await api("/api/admin/bundles");
          if (!cancelled) setBundles(data.bundles || []);
        } else if (section === "customers") {
          const params = new URLSearchParams({ page: "1", limit: "50" });
          if (query.trim()) params.set("q", query.trim());
          const data = await api(`/api/admin/customers?${params.toString()}`);
          if (!cancelled) setCustomers(data.customers || []);
        } else if (section === "finance") {
          const params = new URLSearchParams({ from: reportFrom, to: reportTo });
          const data = await api("/api/admin/reports/financial?" + params.toString());
          if (!cancelled) setReport(data);
        } else if (section === "audit") {
          const data = await api(`/api/admin/audit-logs?page=${auditPage}&limit=25`);
          if (!cancelled) { setAuditLogs(data.logs || []); setAuditPages(Math.max(1, data.pagination?.pages || 1)); }
        } else if (section === "support") {
          const params = new URLSearchParams({ page: "1", limit: "50" });
          if (supportStatusFilter) params.set("status", supportStatusFilter);
          if (query.trim()) params.set("q", query.trim());
          const data = await api(`/api/admin/support-tickets?${params.toString()}`);
          if (!cancelled) setSupportTickets(data.tickets || []);
        } else if (section === "providers") {
          const data = await api("/api/admin/providers/balances");
          if (!cancelled) setProviders(data.providers || []);
        }
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : "Unable to load data."); }
      finally { if (!cancelled) setBusy(false); }
    };
    const timer = window.setTimeout(load, section === "orders" ? 250 : 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [token, user, section, status, query, refreshKey, reportFrom, reportTo, orderId, auditPage, supportStatusFilter, paymentPage, paymentStatusFilter, paymentPurposeFilter, walletPage, refundFilter, walletReconPage, api]);

  async function login(event: React.FormEvent) {
    event.preventDefault(); setLoginBusy(true); setError("");
    try {
      const response = await fetch(`${API}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim(), password }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.token) throw new Error(data.error || "Unable to sign in.");
      await verifySession(data.token);
      localStorage.setItem("cellulite-admin-token", data.token);
      setPassword("");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to sign in."); }
    finally { setLoginBusy(false); }
  }

  async function createBundle(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await api("/api/bundles", { method: "POST", body: JSON.stringify({ ...bundleForm, price: Number(bundleForm.price), providerCost: Number(bundleForm.providerCost || 0) }) });
      setBundleForm({ network: "MTN", size: "", validity: "30 Days", price: "", providerCost: "", isPopular: false });
      const data = await api("/api/admin/bundles"); setBundles(data.bundles || []);
      setNotice("Bundle created successfully.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create bundle."); }
  }

  async function saveProviderMapping(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    const payload = mappingForm.provider === "DATAMINES"
      ? { provider: mappingForm.provider, dataMinesProductId: Number(mappingForm.dataMinesProductId) }
      : { provider: mappingForm.provider, techlinkProductName: mappingForm.techlinkProductName.trim() };
    try {
      await api(`/api/admin/bundles/${encodeURIComponent(mappingForm.bundleId)}/provider`, { method: "PATCH", body: JSON.stringify(payload) });
      const data = await api("/api/admin/bundles"); setBundles(data.bundles || []);
      setNotice("Provider mapping saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save provider mapping."); }
  }

  async function saveAdminPermissions(administrator: AdminUser) {
    setError(""); setNotice("");
    const permissions = permissionDrafts[administrator._id] ?? administrator.adminPermissions ?? [];
    try {
      await api("/api/admin/administrators/" + encodeURIComponent(administrator._id) + "/permissions", {
        method: "PATCH", body: JSON.stringify({ permissions }),
      });
      setNotice("Administrator permissions updated and recorded in the audit history.");
      setRefreshKey(value => value + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update administrator permissions."); }
  }

  async function requestRefund(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await api("/api/admin/finance/refunds", { method: "POST", body: JSON.stringify({
        orderId: refundOrderId.trim(), amount: Number(refundAmount), reason: refundReason.trim(),
      }) });
      setRefundOrderId(""); setRefundAmount(""); setRefundReason("");
      setNotice("Refund request recorded. A different administrator must approve it.");
      setRefreshKey(value => value + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to request refund."); }
  }

  async function updateRefund(refund: RefundRecord, action: "approve" | "reject" | "process" | "reconcile") {
    setError(""); setNotice("");
    if (action === "process" && !window.confirm("Submit the approved refund for order " + refund.orderId + "? This may initiate an external payment reversal.")) return;
    let body: Record<string, unknown> | undefined;
    if (action === "reject") {
      const reason = window.prompt("Enter the reason for rejecting this refund (at least 8 characters):") || "";
      if (reason.trim().length < 8) return;
      body = { reason: reason.trim() };
    }
    try {
      const data = await api("/api/admin/finance/refunds/" + encodeURIComponent(refund._id) + "/" + action, {
        method: "POST", ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setNotice(data.message || "Refund " + action + " action completed.");
      setRefreshKey(value => value + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to " + action + " refund."); }
  }


  async function requestWalletAdjustment(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await api("/api/admin/finance/wallet-adjustments", {
        method: "POST",
        body: JSON.stringify({
          customerId: adjustmentCustomerId, direction: adjustmentDirection,
          amount: Number(adjustmentAmount), reason: adjustmentReason.trim(),
        }),
      });
      setAdjustmentCustomerId(""); setAdjustmentAmount(""); setAdjustmentReason("");
      setNotice("Wallet adjustment request recorded. A different administrator must approve it.");
      setRefreshKey(value => value + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to request wallet adjustment."); }
  }

  async function reviewWalletAdjustment(adjustment: WalletAdjustmentRecord, action: "approve" | "reject") {
    setError(""); setNotice("");
    if (action === "approve" && !window.confirm("Apply this wallet " + adjustment.direction.toLowerCase() + " of " + money(adjustment.amountPesewas / 100) + "? The balance and immutable ledger will be updated together.")) return;
    let body: Record<string, unknown> | undefined;
    if (action === "reject") {
      const reason = window.prompt("Enter a reason for rejecting this adjustment (at least 8 characters):") || "";
      if (reason.trim().length < 8) return;
      body = { reason: reason.trim() };
    }
    try {
      const data = await api("/api/admin/finance/wallet-adjustments/" + encodeURIComponent(adjustment._id) + "/" + action, {
        method: "POST", ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setNotice(data.message || "Wallet adjustment " + action + " completed.");
      setRefreshKey(value => value + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to " + action + " wallet adjustment."); }
  }

  async function resolveSecurityAlert(alert: SecurityAlertRecord) {
    if (!window.confirm("Mark this alert as reviewed and resolved?")) return;
    setError(""); setNotice("");
    try {
      await api("/api/admin/finance/security/alerts/" + encodeURIComponent(alert._id) + "/resolve", { method: "POST" });
      setNotice("Security alert resolved and recorded in the audit history.");
      setRefreshKey(value => value + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to resolve security alert."); }
  }

  async function runSecurityScan() {
    setError(""); setNotice("");
    try {
      const data = await api("/api/admin/finance/security/scan", { method: "POST" });
      setSecurityAlerts(data.alerts || []);
      setNotice("Security scan completed. " + (data.scannedSignals || 0) + " active signal(s) detected.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to run security scan."); }
  }

  async function loadCustomerDetail(customerId: string) {
    setError(""); setCustomerDetail(null);
    try { const data = await api("/api/admin/customers/" + encodeURIComponent(customerId)); setCustomerDetail(data); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load customer history."); }
  }


  async function openSupportTicket(ticketId: string) {
    setError(""); setSupportTicket(null);
    try { const data = await api(`/api/admin/support-tickets/${encodeURIComponent(ticketId)}`); setSupportTicket(data.ticket || null); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load support request."); }
  }

  async function replyToSupportTicket(event: React.FormEvent) {
    event.preventDefault();
    if (!supportTicket || !supportReply.trim()) return;
    setError(""); setNotice("");
    try {
      const data = await api(`/api/admin/support-tickets/${encodeURIComponent(supportTicket._id)}/messages`, { method: "POST", body: JSON.stringify({ message: supportReply }) });
      setSupportTicket(data.ticket);
      setSupportReply("");
      setNotice("Reply sent to customer.");
      const list = await api("/api/admin/support-tickets?page=1&limit=50");
      setSupportTickets(list.tickets || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to send reply."); }
  }

  async function updateSupportStatus(nextStatus: string) {
    if (!supportTicket) return;
    setError(""); setNotice("");
    try {
      const data = await api(`/api/admin/support-tickets/${encodeURIComponent(supportTicket._id)}/status`, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) });
      setSupportTicket(data.ticket);
      setNotice("Support request status updated.");
      const list = await api("/api/admin/support-tickets?page=1&limit=50");
      setSupportTickets(list.tickets || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update support status."); }
  }

  function exportFinancialReport() {
    if (!report) return;
    const rows = [["Date","Paid orders","Refunded orders","Gross collected (GHS)","Refunds (GHS)","Net collected (GHS)"], ...report.daily.map(row => [row.date,row.paidCount,row.refundedCount,row.grossCollected.toFixed(2),row.refunds.toFixed(2),row.netCollected.toFixed(2)])];
    const csv = "\uFEFF" + rows.map(row => row.map(value => JSON.stringify(String(value))).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "cellulite-financial-report-" + reportFrom + "-to-" + reportTo + ".csv"; link.click(); URL.revokeObjectURL(url);
  }

  async function toggleBundle(bundle: Bundle) {
    const action = bundle.active ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${action} ${bundle.network} ${bundle.size}? ${bundle.active ? "Customers will no longer be able to purchase it." : "It will become available to customers."}`)) return;
    setError(""); setNotice("");
    try {
      await api(`/api/admin/bundles/${encodeURIComponent(bundle.bundleId)}/status`, { method: "PATCH", body: JSON.stringify({ active: !bundle.active }) });
      const data = await api("/api/admin/bundles"); setBundles(data.bundles || []);
      setNotice(`Bundle ${action}d successfully.`);
    } catch (e) { setError(e instanceof Error ? e.message : `Unable to ${action} bundle.`); }
  }

  async function reconcile(orderId: string) {
    if (!window.confirm("Check the current delivery status with Data Mines? This will not submit a new order.")) return;
    setError(""); setNotice("");
    try {
      await api(`/api/admin/orders/${encodeURIComponent(orderId)}/reconcile`, { method: "POST" });
      setNotice(`Provider status refreshed for ${orderId}.`);
      const data = await api("/api/admin/orders?page=1&limit=50");
      setOrders(data.orders || []);
      if (section === "order-detail" && orderId) { const detail = await api(`/api/admin/orders/${encodeURIComponent(orderId)}`); setOrderDetail(detail.order || null); }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to reconcile provider status."); }
  }

  async function fulfill(orderId: string) {
    if (!window.confirm("Submit this paid order to its configured data provider? Only continue if the order is eligible and has not already been submitted.")) return;
    setError(""); setNotice("");
    try {
      await api(`/api/admin/orders/${encodeURIComponent(orderId)}/fulfill`, { method: "POST" });
      setNotice(`Fulfillment request submitted for ${orderId}.`);
      const data = await api(`/api/admin/orders?page=1&limit=50`); setOrders(data.orders || []);
      if (section === "order-detail" && orderId) { const detail = await api(`/api/admin/orders/${encodeURIComponent(orderId)}`); setOrderDetail(detail.order || null); }
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to submit fulfillment."); }
  }

  const nav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "orders", label: "Orders", icon: ArrowLeftRight },
    { id: "payments", label: "Payments", icon: CircleDollarSign },
    { id: "wallets", label: "Wallets", icon: WalletCards },
    { id: "refunds", label: "Refunds", icon: ArrowDownToLine },
    { id: "adjustments", label: "Wallet adjustments", icon: WalletCards },
    { id: "reconciliation", label: "Reconciliation", icon: ArrowLeftRight },
    { id: "security", label: "Security alerts", icon: ShieldCheck },
    { id: "access", label: "Staff access", icon: ShieldCheck },
    { id: "customers", label: "Customers", icon: Users },
    { id: "support", label: "Support inbox", icon: MessageCircle },
    { id: "finance", label: "Financial reports", icon: CircleDollarSign },
    { id: "bundles", label: "Bundles", icon: Boxes },
    { id: "providers", label: "Providers", icon: Signal },
    { id: "audit", label: "Audit history", icon: Activity },
  ];
  const visibleNav = user?.roles.includes("Admin") ? nav : nav.filter(item => {
    const permissions = user?.adminPermissions || [];
    if (item.id === "refunds") return permissions.includes("finance:read");
    if (item.id === "adjustments") return permissions.includes("finance:read") && (permissions.includes("finance:wallet:adjust:request") || permissions.includes("finance:wallet:adjust:approve"));
    if (item.id === "reconciliation") return permissions.includes("finance:reconcile");
    if (item.id === "security") return permissions.includes("security:read");
    return false;
  });

  if (!user || !token) return <main className="min-h-screen grid lg:grid-cols-[1fr_1fr] bg-white">
    <section className="hidden lg:flex flex-col justify-between bg-slate-950 p-12 text-white relative overflow-hidden">
      <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="relative flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 to-emerald-400 font-black text-xl">C</div><div><p className="font-bold tracking-tight">CelluLite Data</p><p className="text-xs text-slate-400">Administration</p></div></div>
      <div className="relative max-w-lg"><p className="mb-4 text-sm font-semibold uppercase tracking-[.2em] text-sky-300">Operations workspace</p><h1 className="text-5xl font-semibold leading-tight tracking-tight">Clarity and control for every order.</h1><p className="mt-6 max-w-md leading-7 text-slate-400">Manage customer orders, data bundles and provider operations from one secure workspace.</p></div>
      <p className="relative text-xs text-slate-500">Private administrator access · Ghana</p>
    </section>
    <section className="flex items-center justify-center px-6 py-14">
      <form onSubmit={login} className="w-full max-w-md">
        <div className="mb-8 lg:hidden"><div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-sky-500 text-xl font-black text-white">C</div><p className="font-bold">CelluLite Data Admin</p></div>
        <div className="mb-8"><p className="text-sm font-semibold text-sky-600">ADMIN PORTAL</p><h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Welcome back</h2><p className="mt-2 text-sm text-slate-500">Sign in with an administrator account or delegated finance access.</p></div>
        <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label><input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} className="mb-5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100" placeholder="admin@example.com" />
        <label className="mb-2 block text-sm font-medium text-slate-700">Password</label><input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-sky-400 focus:ring-4 focus:ring-sky-100" placeholder="Enter your password" />
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <button disabled={loginBusy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3.5 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60"><ShieldCheck size={18}/>{loginBusy ? "Verifying access…" : "Sign in securely"}</button>
        <p className="mt-5 text-center text-xs leading-5 text-slate-400">Access is restricted by backend administrator permissions. This portal does not create administrator accounts.</p>
      </form>
    </section>
  </main>;

  const stats = overview ? [
    { label: "Total orders", value: overview.orders.totalOrders.toLocaleString(), icon: ArrowLeftRight, tint: "bg-sky-50 text-sky-700" },
    { label: "Paid volume", value: money(overview.orders.paidVolume), icon: CircleDollarSign, tint: "bg-emerald-50 text-emerald-700" },
    { label: "Customers", value: overview.customers.toLocaleString(), icon: Users, tint: "bg-violet-50 text-violet-700" },
    { label: "Active bundles", value: overview.activeBundles.toLocaleString(), icon: Boxes, tint: "bg-amber-50 text-amber-700" },
  ] : [];

  return <div className="min-h-screen">
    {mobileNav && <button aria-label="Close menu" onClick={() => setMobileNav(false)} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-400 font-black text-white">C</div><div><p className="font-bold tracking-tight">CelluLite Data</p><p className="text-xs text-slate-400">Admin workspace</p></div></div><button className="lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={20}/></button></div>
      <nav className="flex-1 space-y-1 px-4 py-6">{visibleNav.map(item => { const Icon = item.icon; return <button key={item.id} onClick={() => { setSection(item.id); router.push(item.id === "overview" ? "/" : item.id === "finance" ? "/reports" : "/" + item.id); setMobileNav(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${section === item.id ? "bg-sky-50 text-sky-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon size={18}/>{item.label}{section === item.id && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sky-500"/>}</button>; })}</nav>
      <div className="border-t border-slate-100 p-4"><div className="mb-3 rounded-xl bg-slate-50 p-3"><p className="truncate text-sm font-semibold">{user.name || "Administrator"}</p><p className="truncate text-xs text-slate-500">{user.email}</p><span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700"><ShieldCheck size={12}/> Admin verified</span></div><button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-rose-50 hover:text-rose-700"><LogOut size={17}/> Sign out</button></div>
    </aside>
    <div className="min-h-screen lg:pl-72">
      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur md:px-8">
        <div className="flex items-center gap-3"><button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21}/></button><div><p className="text-xs font-medium uppercase tracking-wider text-slate-400">CelluLite Data / Admin</p><h1 className="text-lg font-semibold capitalize text-slate-900">{section}</h1></div></div>
        <div className="flex items-center gap-3"><span className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> Secure session</span><button onClick={() => setRefreshKey(value => value + 1)} className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50" aria-label="Refresh current view"><RefreshCw size={17}/></button></div>
      </header>
      <main className="mx-auto max-w-[1500px] space-y-6 p-4 md:p-8">
        {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700"><CircleAlert size={18} className="mt-0.5 shrink-0"/>{error}<button onClick={() => setError("")} className="ml-auto"><X size={16}/></button></div>}
        {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><CheckCircle2 size={18}/>{notice}<button onClick={() => setNotice("")} className="ml-auto"><X size={16}/></button></div>}
        {section === "overview" && <><div><h2 className="text-2xl font-semibold tracking-tight">Good to see you, {user.name || "Administrator"}</h2><p className="mt-1 text-sm text-slate-500">Here is the latest operational snapshot.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(s => { const Icon = s.icon; return <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{s.label}</span><span className={`grid h-10 w-10 place-items-center rounded-xl ${s.tint}`}><Icon size={19}/></span></div><p className="mt-5 text-2xl font-semibold tracking-tight">{s.value}</p></div>; })}</div><div className="grid gap-4 lg:grid-cols-2"><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"><h3 className="font-semibold">Order health</h3><p className="mt-1 text-sm text-slate-500">Current order states from the backend.</p><div className="mt-6 space-y-4">{[{label:"Paid",value:overview?.orders.paidOrders || 0,color:"bg-emerald-500"},{label:"Processing",value:overview?.orders.processingOrders || 0,color:"bg-sky-500"},{label:"Completed",value:overview?.orders.completedOrders || 0,color:"bg-violet-500"},{label:"Failed",value:overview?.orders.failedOrders || 0,color:"bg-rose-500"}].map(x => <div key={x.label}><div className="mb-2 flex justify-between text-sm"><span className="text-slate-600">{x.label}</span><strong>{x.value}</strong></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${x.color}`} style={{width:`${overview?.orders.totalOrders ? Math.min(100, x.value / overview.orders.totalOrders * 100) : 0}%`}}/></div></div>)}</div></div><div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"><h3 className="font-semibold">Operations shortcuts</h3><p className="mt-1 text-sm text-slate-500">Jump into common administration tasks.</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{[{label:"Review orders",desc:"Search and monitor customer purchases",icon:ArrowLeftRight,id:"orders"},{label:"Manage bundles",desc:"Create and review available packages",icon:Boxes,id:"bundles"},{label:"Provider health",desc:"Check provider wallet connectivity",icon:Activity,id:"providers"}].map(x=>{const Icon=x.icon;return <button key={x.id} onClick={()=>{setSection(x.id);router.push(x.id==="overview"?"/":x.id==="finance"?"/reports":"/"+x.id)}} className="rounded-xl border border-slate-200 p-4 text-left transition hover:border-sky-200 hover:bg-sky-50/50"><Icon size={19} className="text-sky-600"/><p className="mt-3 text-sm font-semibold">{x.label}</p><p className="mt-1 text-xs leading-5 text-slate-500">{x.desc}</p></button>;})}</div></div></div></>}
        {section === "order-detail" && <><div className="flex flex-wrap items-start justify-between gap-3"><div><button onClick={() => router.push("/orders")} className="mb-3 text-sm font-semibold text-sky-700 hover:text-sky-900">← Back to orders</button><h2 className="text-2xl font-semibold tracking-tight">Order details</h2><p className="mt-1 text-sm text-slate-500">Full payment and delivery record for {orderId}.</p></div></div>{orderDetail ? <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Amount",value:money(orderDetail.amount)},{label:"Payment",value:orderDetail.paymentStatus},{label:"Order status",value:orderDetail.orderStatus},{label:"Fulfillment",value:orderDetail.fulfillmentStatus || "—"}].map(item=><div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{item.label}</p><p className="mt-2 text-xl font-semibold">{item.value}</p></div>)}</div><div className="grid gap-4 lg:grid-cols-2"><section className="rounded-2xl border border-slate-200 bg-white p-6"><h3 className="font-semibold">Purchase information</h3><dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">{[["Order reference",orderDetail.orderId],["Customer",orderDetail.customer?.name || "Customer"],["Email",orderDetail.customer?.email || "—"],["Network",orderDetail.network || "—"],["Bundle",orderDetail.bundleSize || "—"],["Validity",orderDetail.validity || "—"],["Recipient",orderDetail.recipientPhone || "—"],["Created",date(orderDetail.createdAt)]].map(([label,value])=><div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words font-medium text-slate-800">{value}</dd></div>)}</dl></section><section className="rounded-2xl border border-slate-200 bg-white p-6"><h3 className="font-semibold">Payment and fulfillment</h3><dl className="mt-4 grid gap-4 text-sm">{[["Payment method",orderDetail.paymentMethod || "—"],["Payment provider",orderDetail.paymentProvider || "—"],["Payment reference",orderDetail.providerReference || orderDetail.providerPaymentId || "—"],["Delivery provider",orderDetail.fulfillmentProvider || "—"],["Paid at",date(orderDetail.paidAt || "")],["Completed at",date(orderDetail.completedAt || "")],["Refunded at",date(orderDetail.refundedAt || "")],["Failure reason",orderDetail.failureReason || "None recorded"]].map(([label,value])=><div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words font-medium text-slate-800">{value || "—"}</dd></div>)}</dl></section></div>{orderDetail.fulfillmentProvider==="DATAMINES" && orderDetail.fulfillmentStatus==="UNKNOWN" && <button onClick={()=>reconcile(orderId)} className="rounded-xl border border-amber-200 px-4 py-3 text-sm font-semibold text-amber-700 hover:bg-amber-50">Reconcile Data Mines status</button>}{orderDetail.paymentStatus==="PAID" && !["COMPLETED","PROCESSING"].includes(orderDetail.orderStatus) && <button onClick={()=>fulfill(orderId)} className="ml-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800">Submit fulfillment</button>}</> : <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{busy ? "Loading order details…" : "Order details are unavailable."}</p>}</>}
        {section === "orders" && <><div><h2 className="text-2xl font-semibold tracking-tight">Order management</h2><p className="mt-1 text-sm text-slate-500">Search customer orders and review payment and fulfillment states.</p></div><div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft sm:flex-row"><div className="relative flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search order reference or phone" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"/></div><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="">All order statuses</option>{["NEW","AWAITING_PAYMENT","PAID","PROCESSING","COMPLETED","FAILED","CANCELLED","REFUNDED"].map(s=><option key={s}>{s}</option>)}</select></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Recent orders</h3><span className="text-xs text-slate-400">{orders.length} shown</span></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr>{["Order","Customer","Bundle","Amount","Payment","Delivery","Placed","Action"].map(x=><th key={x} className="px-4 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{orders.map(o=><tr key={o.orderId} className="hover:bg-slate-50/70"><td className="px-4 py-4"><button onClick={()=>router.push(`/orders/${encodeURIComponent(o.orderId)}`)} className="font-semibold text-sky-700 hover:underline">{o.orderId}</button></td><td className="px-4 py-4"><p className="font-medium">{typeof o.userId === "object" && o.userId?.name ? o.userId.name : "Customer"}</p><p className="text-xs text-slate-500">{typeof o.userId === "object" && o.userId?.email ? o.userId.email : o.recipientPhone || "—"}</p></td><td className="px-4 py-4">{o.network} · {o.bundleSize}</td><td className="px-4 py-4 font-medium">{money(o.amount)}</td><td className="px-4 py-4"><Status value={o.paymentStatus}/></td><td className="px-4 py-4"><Status value={o.orderStatus}/></td><td className="px-4 py-4 text-xs text-slate-500">{date(o.createdAt)}</td><td className="px-4 py-4">{o.fulfillmentProvider==="DATAMINES" && o.fulfillmentStatus==="UNKNOWN" ? <button onClick={()=>reconcile(o.orderId)} className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50">Reconcile</button> : o.paymentStatus==="PAID" && !["COMPLETED","PROCESSING"].includes(o.orderStatus) ? <button onClick={()=>fulfill(o.orderId)} className="rounded-lg border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-50">Fulfill</button> : <span className="text-xs text-slate-400">—</span>}</td></tr>)}</tbody></table>{!orders.length && <div className="p-10 text-center text-sm text-slate-500">{busy ? "Loading orders…" : "No matching orders found."}</div>}</div></div></>}
        {section === "customers" && <><div><h2 className="text-2xl font-semibold tracking-tight">Customer accounts</h2><p className="mt-1 text-sm text-slate-500">Search registered customers and review their account details. Sensitive credentials are never exposed.</p></div><div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"><Search size={17} className="absolute left-7 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search customer name, email or phone" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"/></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Customers</h3><p className="mt-1 text-xs text-slate-500">{customers.length} shown · latest registrations first</p></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr>{["Customer","Email","Phone","Joined","Role"].map(x=><th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{customers.map(customer=><tr key={customer._id} onClick={() => loadCustomerDetail(customer._id)} className="cursor-pointer hover:bg-sky-50/60"><td className="px-5 py-4 font-semibold">{customer.name || "Customer"}<span className="ml-2 text-xs font-medium text-sky-700">View history</span></td><td className="px-5 py-4">{customer.email}</td><td className="px-5 py-4">{customer.phone || "—"}</td><td className="px-5 py-4 text-xs text-slate-500">{date(customer.createdAt)}</td><td className="px-5 py-4"><Status value={customer.roles.includes("Admin") ? "ADMIN" : "CUSTOMER"}/></td></tr>)}</tbody></table>{!customers.length && <p className="p-8 text-center text-sm text-slate-500">{busy ? "Loading customers…" : "No customers found."}</p>}</div></div></>}
        {section === "finance" && <><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><h2 className="text-2xl font-semibold tracking-tight">Financial reports</h2><p className="mt-1 text-sm text-slate-500">Recorded payments and refunds by transaction date, in Ghana cedis.</p></div><button onClick={exportFinancialReport} disabled={!report || !report.daily.length} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40"><ArrowDownToLine size={16}/> Export CSV</button></div>
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end"><label className="grid gap-1 text-xs font-semibold text-slate-500">From<input type="date" value={reportFrom} max={reportTo} onChange={e=>setReportFrom(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800"/></label><label className="grid gap-1 text-xs font-semibold text-slate-500">To<input type="date" value={reportTo} min={reportFrom} max={new Date().toISOString().slice(0,10)} onChange={e=>setReportTo(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800"/></label><p className="text-xs text-slate-400">Maximum range: 366 days.</p></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Gross collected",value:money(report?.totals.grossCollected||0)},{label:"Refunds recorded",value:money(report?.totals.refunds||0)},{label:"Net collected",value:money(report?.totals.netCollected||0)},{label:"Paid / refunded orders",value:(report?.totals.paidCount||0)+" / "+(report?.totals.refundedCount||0)}].map(item=><div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"><p className="text-sm text-slate-500">{item.label}</p><p className="mt-3 text-2xl font-semibold">{item.value}</p></div>)}</div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Daily breakdown</h3></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Date","Paid","Refunded","Gross","Refunds","Net"].map(x=><th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{report?.daily.map(row=><tr key={row.date}><td className="px-5 py-3 font-medium">{row.date}</td><td className="px-5 py-3">{row.paidCount}</td><td className="px-5 py-3">{row.refundedCount}</td><td className="px-5 py-3">{money(row.grossCollected)}</td><td className="px-5 py-3">{money(row.refunds)}</td><td className="px-5 py-3 font-semibold">{money(row.netCollected)}</td></tr>)}</tbody></table>{!report?.daily.length && <p className="p-8 text-center text-sm text-slate-500">{busy?"Loading report…":"No recorded payments or refunds in this date range."}</p>}</div></div>{report?.note && <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">{report.note}</p>}</>}
        {customerDetail && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="Customer order history"><div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-sky-600">Customer profile</p><h2 className="mt-1 text-xl font-semibold">{customerDetail.customer.name || "Customer"}</h2><p className="mt-1 text-sm text-slate-500">{customerDetail.customer.email} · {customerDetail.customer.phone || "No phone saved"}</p></div><button onClick={()=>setCustomerDetail(null)} aria-label="Close customer history" className="rounded-lg p-2 hover:bg-slate-100"><X size={18}/></button></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{[{label:"Orders",value:customerDetail.summary.totalOrders},{label:"Paid orders",value:customerDetail.summary.paidOrders},{label:"Net paid",value:money(customerDetail.summary.totalPaid-customerDetail.summary.totalRefunded)}].map(x=><div key={x.label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{x.label}</p><p className="mt-2 text-xl font-semibold">{x.value}</p></div>)}</div><div className="mt-6"><h3 className="font-semibold">Recent order history</h3><div className="mt-3 divide-y divide-slate-100">{customerDetail.recentOrders.map(order=><div key={order.orderId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{order.orderId}</p><p className="mt-1 text-xs text-slate-500">{order.network} · {order.bundleSize} · {date(order.createdAt)}</p></div><div className="text-right"><p className="font-semibold">{money(order.amount)}</p><p className="mt-1 text-xs text-slate-500">{order.paymentStatus} / {order.orderStatus}</p></div></div>)}{!customerDetail.recentOrders.length && <p className="py-5 text-sm text-slate-500">No orders recorded.</p>}</div></div></div></div>}
        {section === "access" && <><div><h2 className="text-2xl font-semibold tracking-tight">Staff access control</h2><p className="mt-1 text-sm text-slate-500">Grant finance permissions to staff accounts. Every change is recorded in the audit log.</p></div><div className="relative rounded-2xl border border-slate-200 bg-white p-4"><Search size={17} className="absolute left-7 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find an account by name or email" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"/></div><div className="space-y-4">{adminUsers.filter(person=>!person.roles.includes("Admin")).map(person=><div key={person._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{person.name||"Staff account"}</h3><p className="text-sm text-slate-500">{person.email}</p><p className="mt-1 text-xs text-slate-400">{person.roles.join(" · ")}</p></div><button onClick={()=>saveAdminPermissions(person)} className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white">Save permissions</button></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{permissionCatalog.map(permission=><label key={permission} className="flex items-center gap-2 rounded-xl border border-slate-100 p-3 text-sm"><input type="checkbox" checked={(permissionDrafts[person._id]??person.adminPermissions??[]).includes(permission)} onChange={e=>setPermissionDrafts(current=>{const selected=current[person._id]??person.adminPermissions??[];let next=e.target.checked?[...selected,permission]:selected.filter(value=>value!==permission);if(e.target.checked&&permission.startsWith("finance:")&&permission!=="finance:read"&&!next.includes("finance:read"))next=[...next,"finance:read"];if(!e.target.checked&&permission==="finance:read")next=next.filter(value=>!value.startsWith("finance:"));if(e.target.checked&&permission.startsWith("security:")&&permission!=="security:read"&&!next.includes("security:read"))next=[...next,"security:read"];if(!e.target.checked&&permission==="security:read")next=next.filter(value=>!value.startsWith("security:"));return {...current,[person._id]:next};})}/><span>{permission}</span></label>)}</div></div>)}{!adminUsers.some(person=>!person.roles.includes("Admin"))&&<p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No matching customer accounts found. Search for a customer account to grant staff permissions.</p>}</div><p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Full administrators retain unrestricted access. Delegated finance staff only see the refund workspace and only perform actions granted to their account.</p></>}

        {section === "adjustments" && <><div><h2 className="text-2xl font-semibold tracking-tight">Wallet adjustments</h2><p className="mt-1 text-sm text-slate-500">Controlled credits and debits. Every request needs a different administrator to approve it.</p></div>{(user.roles.includes("Admin") || user.adminPermissions?.includes("finance:wallet:adjust:request")) && <form onSubmit={requestWalletAdjustment} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft md:grid-cols-2"><div className="md:col-span-2"><h3 className="font-semibold">Request a wallet adjustment</h3><p className="mt-1 text-xs text-slate-500">Select a customer, amount and direction. No balance changes until a second administrator approves.</p></div><label className="text-sm font-medium">Find customer<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name or email" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"/></label><label className="text-sm font-medium">Customer account<select required value={adjustmentCustomerId} onChange={e=>setAdjustmentCustomerId(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"><option value="">Choose customer</option>{customers.map(customer=><option key={customer._id} value={customer._id}>{customer.name||"Customer"} · {customer.email}</option>)}</select></label><label className="text-sm font-medium">Adjustment type<select value={adjustmentDirection} onChange={e=>setAdjustmentDirection(e.target.value as "CREDIT"|"DEBIT")} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"><option value="CREDIT">Credit wallet</option><option value="DEBIT">Debit wallet</option></select></label><label className="text-sm font-medium">Amount (GHS)<input required type="number" min="0.01" step="0.01" value={adjustmentAmount} onChange={e=>setAdjustmentAmount(e.target.value)} placeholder="0.00" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"/></label><label className="text-sm font-medium md:col-span-2">Reason<textarea required minLength={8} maxLength={500} rows={3} value={adjustmentReason} onChange={e=>setAdjustmentReason(e.target.value)} placeholder="Explain the business reason and supporting context…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"/></label><div className="md:col-span-2"><button disabled={busy} className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Submit adjustment request</button></div></form>}<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Adjustment history</h3><p className="mt-1 text-xs text-slate-500">Applied adjustments are permanently reflected in the wallet ledger.</p></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Reference / customer","Direction","Amount","Reason","Requested by","Status","Actions"].map(x=><th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{walletAdjustments.map(adjustment=><tr key={adjustment._id}><td className="px-4 py-4"><p className="font-semibold">{adjustment.adjustmentReference}</p><p className="text-xs text-slate-500">{typeof adjustment.userId==="object"?adjustment.userId?.name||adjustment.userId?.email:"Customer"}</p></td><td className="px-4 py-4">{adjustment.direction}</td><td className="px-4 py-4 font-semibold">{money(adjustment.amountPesewas/100)}</td><td className="max-w-xs px-4 py-4 text-xs text-slate-600">{adjustment.reason}{adjustment.rejectionReason&&<p className="mt-1 text-rose-600">Rejected: {adjustment.rejectionReason}</p>}</td><td className="px-4 py-4 text-xs">{typeof adjustment.requestedBy==="object"?adjustment.requestedBy?.email||"—":"—"}</td><td className="px-4 py-4"><Status value={adjustment.status}/></td><td className="px-4 py-4"><div className="flex gap-2">{adjustment.status==="REQUESTED"&&(user.roles.includes("Admin")||user.adminPermissions?.includes("finance:wallet:adjust:approve"))&&<><button onClick={()=>reviewWalletAdjustment(adjustment,"approve")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">Approve</button><button onClick={()=>reviewWalletAdjustment(adjustment,"reject")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Reject</button></>}</div></td></tr>)}</tbody></table>{!walletAdjustments.length&&<p className="p-8 text-center text-sm text-slate-500">{busy?"Loading adjustments…":"No wallet adjustment requests found."}</p>}</div></div><p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">A request cannot be approved by its requester. Debits are rejected if the customer does not have sufficient available balance. The balance, ledger entry, adjustment state and audit record commit together.</p></>}
        {section === "reconciliation" && <><div><h2 className="text-2xl font-semibold tracking-tight">Financial reconciliation</h2><p className="mt-1 text-sm text-slate-500">Read-only checks comparing internal records. Findings require investigation; this page never changes customer balances or payment states.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Total wallet accounts",value:String(walletReconTotal)},{label:"Accounts checked on this page",value:String(walletReconChecked)},{label:"Wallet discrepancies on this page",value:String(walletDiscrepancies.length)},{label:"Stale pending payments",value:String(reconciliation?.stalePendingPayments?.length??0)},{label:"Unresolved Paystack refunds",value:String(reconciliation?.unresolvedPaystackRefunds?.length??0)}].map(item=><div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{item.label}</p><p className="mt-2 text-2xl font-semibold">{item.value}</p></div>)}</div><div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Wallet ledger comparison</h3><p className="mt-1 text-xs text-slate-500">Stored wallet balance versus total credits less debits for the selected page of up to 200 wallet accounts.</p></div><button onClick={()=>setRefreshKey(v=>v+1)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Run checks again</button></div>{walletDiscrepancies.length?<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Customer ID","Stored balance","Ledger balance","Difference","Issue"].map(x=><th key={x} className="px-3 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{walletDiscrepancies.map(row=><tr key={row.userId}><td className="px-3 py-3 font-mono text-xs">{row.userId}</td><td className="px-3 py-3">{money(row.balancePesewas/100)}</td><td className="px-3 py-3">{money(row.ledgerBalancePesewas/100)}</td><td className="px-3 py-3 font-semibold text-rose-700">{money(row.differencePesewas/100)}</td><td className="px-3 py-3 text-xs">{row.issue}</td></tr>)}</tbody></table></div>:<p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">No wallet ledger discrepancies were found on this page.</p>}<div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-xs text-slate-500">Page {walletReconPage} of {walletReconPages} · 200 accounts per page</span><div className="flex gap-2"><button disabled={walletReconPage<=1||busy} onClick={()=>setWalletReconPage(p=>Math.max(1,p-1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Previous</button><button disabled={walletReconPage>=walletReconPages||busy} onClick={()=>setWalletReconPage(p=>Math.min(walletReconPages,p+1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Next</button></div></div></div><div className="grid gap-4 lg:grid-cols-2">{[{title:"Completed funding without ledger credit",items:reconciliation?.completedFundingMissingLedger||[],label:"reference" as const},{title:"Paid orders missing successful payment record",items:reconciliation?.paidOrdersMissingPaymentRecord||[],label:"orderId" as const}].map(group=><div key={group.title} className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-semibold">{group.title}</h3>{group.items.length?<ul className="mt-3 space-y-2 text-sm">{group.items.map((item: ReconciliationFinding)=><li key={item[group.label]} className="flex justify-between gap-3 border-b border-slate-100 pb-2"><span className="font-mono text-xs">{item[group.label]}</span><span>{money(item.amount)}</span></li>)}</ul>:<p className="mt-3 text-sm text-slate-500">No findings in the sampled records.</p>}</div>)}</div><div className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-semibold">Stale payments and unresolved refunds</h3><div className="mt-3 grid gap-4 md:grid-cols-2"><div><p className="text-xs font-semibold uppercase text-slate-500">Pending payments over 30 minutes</p>{(reconciliation?.stalePendingPayments||[]).map(item=><p key={item.reference} className="mt-2 text-xs">{item.reference} · {money(item.amount)}</p>)}{!reconciliation?.stalePendingPayments?.length&&<p className="mt-2 text-sm text-slate-500">None found.</p>}</div><div><p className="text-xs font-semibold uppercase text-slate-500">Refunds needing review</p>{(reconciliation?.unresolvedPaystackRefunds||[]).map(item=><p key={item.refundReference} className="mt-2 text-xs">{item.refundReference} · {item.status}</p>)}{!reconciliation?.unresolvedPaystackRefunds?.length&&<p className="mt-2 text-sm text-slate-500">None found.</p>}</div></div></div></>}
        {section === "security" && <><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl font-semibold tracking-tight">Security monitoring</h2><p className="mt-1 text-sm text-slate-500">Detect suspicious payment patterns, uncertain fulfillment, stuck refunds and wallet ledger mismatches.</p></div>{(user.roles.includes("Admin")||user.adminPermissions?.includes("security:scan"))&&<button onClick={runSecurityScan} disabled={busy} className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"><ShieldCheck size={16} className="mr-2 inline"/>Run security scan</button>}</div><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Active alerts</p><p className="mt-2 text-2xl font-semibold">{securityAlerts.filter(alert=>alert.active).length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">High / critical</p><p className="mt-2 text-2xl font-semibold">{securityAlerts.filter(alert=>alert.active&&["HIGH","CRITICAL"].includes(alert.severity)).length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">Resolved alerts</p><p className="mt-2 text-2xl font-semibold">{securityAlerts.filter(alert=>!alert.active).length}</p></div></div><div className="space-y-3">{securityAlerts.map(alert=><div key={alert._id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Status value={alert.severity}/><Status value={alert.active?"ACTIVE":"RESOLVED"}/><span className="text-xs text-slate-500">{alert.type.replaceAll("_"," ")}</span></div><span className="text-xs text-slate-400">{date(alert.lastSeenAt)}</span></div><h3 className="mt-3 font-semibold">{alert.title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{alert.description}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-400">{alert.entityType} · {alert.entityId||"—"}</p>{alert.active&&(user.roles.includes("Admin")||user.adminPermissions?.includes("security:resolve"))&&<button onClick={()=>resolveSecurityAlert(alert)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">Mark reviewed / resolve</button>}</div></div>)}{!securityAlerts.length&&<p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No security alerts recorded. Run a scan to check current platform signals.</p>}</div><p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">These are operational anomaly signals, not proof of fraud. Review source records before restricting a customer or changing a transaction. Scans compare all wallet accounts and capped recent payment/refund/order samples. Alerts are never auto-resolved from a partial scan; an authorized administrator must mark them reviewed.</p></>}
        {section === "refunds" && <><div><h2 className="text-2xl font-semibold tracking-tight">Refund management</h2><p className="mt-1 text-sm text-slate-500">Request, review and reconcile refunds. The requester cannot approve their own request.</p></div>{(user.roles.includes("Admin") || user.adminPermissions?.includes("finance:refund:request")) && <form onSubmit={requestRefund} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft md:grid-cols-2"><div className="md:col-span-2"><h3 className="font-semibold">Create refund request</h3><p className="mt-1 text-xs text-slate-500">Only paid orders with a recorded successful payment can be refunded. A different administrator must approve each request.</p></div><label className="text-sm font-medium text-slate-700">Order reference<input required value={refundOrderId} onChange={e=>setRefundOrderId(e.target.value)} placeholder="CLD-…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"/></label><label className="text-sm font-medium text-slate-700">Refund amount (GHS)<input required type="number" min="0.01" step="0.01" value={refundAmount} onChange={e=>setRefundAmount(e.target.value)} placeholder="0.00" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"/></label><label className="text-sm font-medium text-slate-700 md:col-span-2">Reason<textarea required minLength={8} maxLength={500} rows={3} value={refundReason} onChange={e=>setRefundReason(e.target.value)} placeholder="Explain why this customer should receive a refund…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal"/></label><div className="md:col-span-2"><button disabled={busy} className="rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50">Submit refund request</button></div></form>}<div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Refund requests</h3><p className="text-xs text-slate-500">Provider refunds are not complete until Paystack reports processed.</p></div><select value={refundFilter} onChange={e=>setRefundFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="">All statuses</option>{["REQUESTED","APPROVED","PROCESSING","PENDING","NEEDS_ATTENTION","UNKNOWN","SUCCEEDED","FAILED","REJECTED"].map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[1100px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr>{["Refund / order","Customer","Amount","Method","Status","Requested by","Date","Actions"].map(x=><th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{refunds.map(refund=><tr key={refund._id}><td className="px-4 py-4"><p className="font-semibold">{refund.refundReference}</p><p className="mt-1 text-xs text-slate-500">{refund.orderId}</p>{refund.failureReason&&<p className="mt-1 max-w-[220px] text-xs text-rose-600">{refund.failureReason}</p>}</td><td className="px-4 py-4"><p className="font-medium">{typeof refund.userId==="object"?refund.userId?.name||"Customer":"Customer"}</p><p className="text-xs text-slate-500">{typeof refund.userId==="object"?refund.userId?.email||"—":"—"}</p></td><td className="px-4 py-4 font-semibold">{money(refund.amountPesewas/100)}</td><td className="px-4 py-4">{refund.method==="WALLET"?"Wallet credit":"Paystack"}</td><td className="px-4 py-4"><Status value={refund.status}/><p className="mt-1 text-xs text-slate-400">{refund.paystackStatus||""}</p></td><td className="px-4 py-4 text-xs">{typeof refund.requestedBy==="object"?refund.requestedBy?.email||"—":"—"}</td><td className="px-4 py-4 text-xs text-slate-500">{date(refund.requestedAt)}</td><td className="px-4 py-4"><div className="flex flex-wrap gap-2">{refund.status==="REQUESTED"&&(user.roles.includes("Admin") || user.adminPermissions?.includes("finance:refund:approve"))&&<><button onClick={()=>updateRefund(refund,"approve")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">Approve</button><button onClick={()=>updateRefund(refund,"reject")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Reject</button></>}{refund.status==="APPROVED"&&(user.roles.includes("Admin") || user.adminPermissions?.includes("finance:refund:process"))&&<button onClick={()=>updateRefund(refund,"process")} className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white">Process</button>}{refund.method==="PAYSTACK"&&(user.roles.includes("Admin") || user.adminPermissions?.includes("finance:refund:process"))&&["PROCESSING","PENDING","NEEDS_ATTENTION","UNKNOWN"].includes(refund.status)&&<button onClick={()=>updateRefund(refund,"reconcile")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">Reconcile</button>}</div></td></tr>)}</tbody></table>{!refunds.length&&<p className="p-8 text-center text-sm text-slate-500">{busy?"Loading refund requests…":"No refund requests found."}</p>}</div></div><div className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Wallet-paid order refunds are credited to the customer&apos;s CelluLite Wallet. Paystack refunds remain pending until a signed webhook or reconciliation confirms the final state. If a submission times out, reconcile it—never submit it again.</div></>}
        {section === "payments" && <><div><h2 className="text-2xl font-semibold tracking-tight">Payment records</h2><p className="mt-1 text-sm text-slate-500">Review verified Paystack order payments and wallet funding attempts. This page is read-only.</p></div><div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft lg:flex-row"><div className="relative flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>{setQuery(e.target.value);setPaymentPage(1);}} placeholder="Search payment or order reference" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"/></div><select value={paymentStatusFilter} onChange={e=>{setPaymentStatusFilter(e.target.value);setPaymentPage(1);}} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="">All payment statuses</option><option value="PENDING">Pending</option><option value="SUCCESS">Successful</option><option value="FAILED">Failed</option></select><select value={paymentPurposeFilter} onChange={e=>{setPaymentPurposeFilter(e.target.value);setPaymentPage(1);}} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="">All payment types</option><option value="ORDER_PAYMENT">Data order</option><option value="WALLET_FUNDING">Wallet funding</option></select></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Recorded payments</h3><span className="text-xs text-slate-400">Page {paymentPage} of {paymentPages}</span></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr>{["Reference","Customer","Type","Amount","Provider / channel","Status","Created","Verified"].map(x=><th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{payments.map(payment=><tr key={payment._id}><td className="px-5 py-4"><p className="font-semibold text-slate-800">{payment.reference}</p>{payment.orderId && <p className="mt-1 text-xs text-slate-400">Order: {payment.orderId}</p>}{payment.failureReason && <p className="mt-1 max-w-xs text-xs text-rose-600">{payment.failureReason}</p>}</td><td className="px-5 py-4"><p className="font-medium">{payment.customer?.name || "Customer"}</p><p className="text-xs text-slate-500">{payment.customer?.email || "—"}</p></td><td className="px-5 py-4">{payment.purpose==="WALLET_FUNDING"?"Wallet funding":"Data order"}</td><td className="px-5 py-4 font-semibold">{money(payment.amount)}</td><td className="px-5 py-4"><p>{payment.provider}</p><p className="text-xs text-slate-500">{payment.channel || "—"}</p></td><td className="px-5 py-4"><Status value={payment.status}/></td><td className="px-5 py-4 text-xs text-slate-500">{date(payment.createdAt)}</td><td className="px-5 py-4 text-xs text-slate-500">{date(payment.verifiedAt || "")}</td></tr>)}</tbody></table>{!payments.length && <p className="p-8 text-center text-sm text-slate-500">{busy?"Loading payment records…":"No payment records found for these filters."}</p>}</div><div className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span className="text-xs text-slate-500">50 records per page · Read-only financial history</span><div className="flex gap-2"><button disabled={paymentPage<=1 || busy} onClick={()=>setPaymentPage(p=>Math.max(1,p-1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Previous</button><button disabled={paymentPage>=paymentPages || busy} onClick={()=>setPaymentPage(p=>Math.min(paymentPages,p+1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Next</button></div></div></div><p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Separate payment records are created from this release onward. Older transactions may remain visible only in their original order or wallet history.</p></>}
        {section === "wallets" && <><div><h2 className="text-2xl font-semibold tracking-tight">Customer wallets</h2><p className="mt-1 text-sm text-slate-500">Review available balances and transaction history. Financial adjustments are deliberately disabled.</p></div><div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"><Search size={17} className="absolute left-7 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>{setQuery(e.target.value);setWalletPage(1);}} placeholder="Search customer name, email or phone" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"/></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Wallet accounts</h3><span className="text-xs text-slate-400">Page {walletPage} of {walletPages}</span></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr>{["Customer","Email","Phone","Available balance","Updated","History"].map(x=><th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{wallets.map(wallet=><tr key={wallet.customer._id}><td className="px-5 py-4 font-semibold">{wallet.customer.name || "Customer"}</td><td className="px-5 py-4">{wallet.customer.email}</td><td className="px-5 py-4">{wallet.customer.phone || "—"}</td><td className="px-5 py-4 font-semibold">{money(wallet.balance)}</td><td className="px-5 py-4 text-xs text-slate-500">{date(wallet.updatedAt || "")}</td><td className="px-5 py-4"><button onClick={async()=>{setError("");setWalletDetail(null);try{const data=await api(`/api/admin/wallets/${encodeURIComponent(wallet.customer._id)}/ledger`);setWalletDetail(data);}catch(e){setError(e instanceof Error?e.message:"Unable to load wallet history.");}}} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50">View ledger</button></td></tr>)}</tbody></table>{!wallets.length && <p className="p-8 text-center text-sm text-slate-500">{busy?"Loading wallets…":"No customer wallets found."}</p>}</div><div className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span className="text-xs text-slate-500">50 customers per page</span><div className="flex gap-2"><button disabled={walletPage<=1||busy} onClick={()=>setWalletPage(p=>Math.max(1,p-1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Previous</button><button disabled={walletPage>=walletPages||busy} onClick={()=>setWalletPage(p=>Math.min(walletPages,p+1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Next</button></div></div></div><div className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">Wallet balances include completed legacy funding after a one-time migration. This page is read-only: no manual credits, debits or refund processing can be initiated here.</div></>}
        {walletDetail && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="Customer wallet ledger"><div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-sky-600">Wallet ledger</p><h2 className="mt-1 text-xl font-semibold">{walletDetail.customer.name || "Customer"}</h2><p className="mt-1 text-sm text-slate-500">{walletDetail.customer.email} · {walletDetail.customer.phone || "No phone saved"}</p><p className="mt-4 text-2xl font-semibold">{money(walletDetail.balance)} <span className="text-sm font-normal text-slate-500">available</span></p></div><button onClick={()=>setWalletDetail(null)} aria-label="Close wallet ledger" className="rounded-lg p-2 hover:bg-slate-100"><X size={18}/></button></div><div className="mt-6 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Transaction","Reference","Amount","Balance after","Date"].map(x=><th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{walletDetail.entries.map(entry=><tr key={entry.reference}><td className="px-4 py-3"><p className="font-semibold">{entry.description || entry.type}</p><p className="text-xs text-slate-500">{entry.type}</p></td><td className="px-4 py-3 text-xs">{entry.orderId || entry.reference}</td><td className={`px-4 py-3 font-semibold ${entry.direction==="CREDIT"?"text-emerald-700":"text-slate-900"}`}>{entry.direction==="CREDIT"?"+":"−"}{money(entry.amount)}</td><td className="px-4 py-3">{money(entry.balanceAfter)}</td><td className="px-4 py-3 text-xs text-slate-500">{date(entry.createdAt)}</td></tr>)}</tbody></table>{!walletDetail.entries.length&&<p className="p-8 text-center text-sm text-slate-500">No ledger entries recorded.</p>}</div></div></div>}
        {section === "bundles" && <><div><h2 className="text-2xl font-semibold tracking-tight">Bundle catalogue</h2><p className="mt-1 text-sm text-slate-500">Create bundles and review the currently published catalogue.</p></div><form onSubmit={createBundle} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft md:grid-cols-6"><div className="md:col-span-6"><h3 className="font-semibold">Add a bundle</h3><p className="mt-1 text-xs text-slate-500">Provider mapping can be configured separately after creation.</p></div><select value={bundleForm.network} onChange={e=>setBundleForm({...bundleForm,network:e.target.value})} className="rounded-xl border border-slate-200 px-3 py-3 text-sm"><option>MTN</option><option>Telecel</option><option>AirtelTigo</option></select><input required value={bundleForm.size} onChange={e=>setBundleForm({...bundleForm,size:e.target.value})} placeholder="Bundle size e.g. 5GB" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/><input required value={bundleForm.validity} onChange={e=>setBundleForm({...bundleForm,validity:e.target.value})} placeholder="Validity" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/><input required type="number" min="0.01" step="0.01" value={bundleForm.price} onChange={e=>setBundleForm({...bundleForm,price:e.target.value})} placeholder="Selling price (GHS)" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/><input type="number" min="0" step="0.01" value={bundleForm.providerCost} onChange={e=>setBundleForm({...bundleForm,providerCost:e.target.value})} placeholder="Provider cost (GHS)" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/><div className="flex items-center justify-between gap-3"><label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={bundleForm.isPopular} onChange={e=>setBundleForm({...bundleForm,isPopular:e.target.checked})}/> Popular</label><button className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800">Create</button></div></form><form onSubmit={saveProviderMapping} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft md:grid-cols-4"><div className="md:col-span-4"><h3 className="font-semibold">Map bundle to a data provider</h3><p className="mt-1 text-xs text-slate-500">Use the exact product identifier or product name supplied by your provider.</p></div><select required value={mappingForm.bundleId} onChange={e=>setMappingForm({...mappingForm,bundleId:e.target.value})} className="rounded-xl border border-slate-200 px-3 py-3 text-sm"><option value="">Select a bundle</option>{bundles.map(b=><option key={b.bundleId} value={b.bundleId}>{b.network} · {b.size} ({b.bundleId})</option>)}</select><select value={mappingForm.provider} onChange={e=>setMappingForm({...mappingForm,provider:e.target.value})} className="rounded-xl border border-slate-200 px-3 py-3 text-sm"><option value="DATAMINES">Data Mines</option><option value="TECHLINK">Techlink</option></select>{mappingForm.provider==="DATAMINES" ? <input required type="number" min="1" step="1" value={mappingForm.dataMinesProductId} onChange={e=>setMappingForm({...mappingForm,dataMinesProductId:e.target.value})} placeholder="Data Mines product ID" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/> : <input required value={mappingForm.techlinkProductName} onChange={e=>setMappingForm({...mappingForm,techlinkProductName:e.target.value})} placeholder="Exact Techlink product name" className="rounded-xl border border-slate-200 px-3 py-3 text-sm"/>}<div className="md:col-span-4"><button className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-700 hover:bg-sky-100">Save provider mapping</button></div></form><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Available bundles</h3></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Network","Bundle","Validity","Price","Provider","Status","Action"].map(x=><th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{bundles.map(b=><tr key={b.bundleId}><td className="px-5 py-4 font-medium">{b.network}</td><td className="px-5 py-4">{b.size}</td><td className="px-5 py-4">{b.validity}</td><td className="px-5 py-4 font-semibold">{money(b.price)}</td><td className="px-5 py-4">{b.provider || "Not mapped"}</td><td className="px-5 py-4"><Status value={b.active?"ACTIVE":"INACTIVE"}/></td><td className="px-5 py-4"><button onClick={()=>toggleBundle(b)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${b.active?"border border-rose-200 text-rose-700 hover:bg-rose-50":"border border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`}>{b.active?"Deactivate":"Activate"}</button></td></tr>)}</tbody></table>{!bundles.length && <p className="p-8 text-center text-sm text-slate-500">No bundles available.</p>}</div></div></>}

        {section === "support" && <><div><h2 className="text-2xl font-semibold tracking-tight">Support inbox</h2><p className="mt-1 text-sm text-slate-500">Respond to customer requests and keep each conversation in one place.</p></div><div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row"><div className="relative flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search ticket reference or subject" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"/></div><select value={supportStatusFilter} onChange={e=>setSupportStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="">All statuses</option>{["open","in_progress","waiting_customer","resolved","closed"].map(s=><option key={s} value={s}>{s.replace("_"," ")}</option>)}</select></div><div className="grid gap-4 xl:grid-cols-[.9fr_1.1fr]"><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Customer requests</h3><p className="mt-1 text-xs text-slate-500">{supportTickets.length} shown</p></div><div className="divide-y divide-slate-100">{supportTickets.map(ticket=><button key={ticket._id} onClick={()=>openSupportTicket(ticket._id)} className={`w-full p-4 text-left transition hover:bg-slate-50 ${supportTicket?._id===ticket._id?"bg-sky-50":""}`}><div className="flex items-start justify-between gap-2"><span className="font-semibold text-slate-900">{ticket.subject}</span><span className="shrink-0 rounded-full bg-sky-50 px-2 py-1 text-[10px] font-bold capitalize text-sky-700">{ticket.status.replace("_"," ")}</span></div><p className="mt-1 text-xs text-slate-500">{ticket.ticketNumber} · {ticket.customer?.name || ticket.customer?.email || "Customer"}</p><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{ticket.messages[ticket.messages.length-1]?.body || "No message"}</p><p className="mt-2 text-[11px] text-slate-400">{date(ticket.lastMessageAt)}</p></button>)}{supportTickets.length===0 && <p className="p-8 text-center text-sm text-slate-500">{busy?"Loading requests…":"No support requests found."}</p>}</div></div><div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">{supportTicket ? <><div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><p className="text-xs font-bold text-sky-700">{supportTicket.ticketNumber}</p><h3 className="mt-1 text-lg font-semibold">{supportTicket.subject}</h3><p className="mt-1 text-xs text-slate-500">{supportTicket.customer?.name || "Customer"} · {supportTicket.customer?.email || "No email"} · {supportTicket.customer?.phone || "No phone"}</p></div><select value={supportTicket.status} onChange={e=>updateSupportStatus(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs"><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting_customer">Waiting customer</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div><div className="mt-3 grid grid-cols-2 gap-3 text-xs text-slate-500"><p>Category: <strong className="capitalize text-slate-700">{supportTicket.category}</strong></p><p>Order: <strong className="text-slate-700">{supportTicket.orderId || "—"}</strong></p></div><div className="my-5 max-h-[460px] space-y-3 overflow-y-auto">{supportTicket.messages.map((message,index)=><div key={message._id || index} className={`max-w-[92%] rounded-xl p-4 ${message.senderRole==="admin"?"ml-auto bg-sky-50":"border border-slate-200 bg-slate-50"}`}><p className="mb-1 text-[11px] font-bold text-slate-500">{message.senderRole==="admin"?"Support team":supportTicket.customer?.name || "Customer"} · {date(message.createdAt)}</p><p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">{message.body}</p></div>)}</div>{supportTicket.status!=="closed" && <form onSubmit={replyToSupportTicket} className="space-y-3 border-t border-slate-100 pt-4"><textarea value={supportReply} onChange={e=>setSupportReply(e.target.value)} required minLength={2} maxLength={5000} rows={4} placeholder="Write a clear reply to the customer…" className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-sky-400"/><button className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800">Send reply</button></form>}</> : <div className="grid min-h-72 place-items-center text-center"><div><MessageCircle className="mx-auto text-slate-300" size={30}/><p className="mt-3 font-semibold text-slate-700">Select a support request</p><p className="mt-1 text-sm text-slate-500">Customer messages and replies will appear here.</p></div></div>}</div></div></>}
        {section === "audit" && <><div><h2 className="text-2xl font-semibold tracking-tight">Administrator audit history</h2><p className="mt-1 text-sm text-slate-500">A record of sensitive operational changes made through this admin workspace.</p></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h3 className="font-semibold">Recent admin actions</h3><span className="text-xs text-slate-400">Page {auditPage} of {auditPages}</span></div><div className="admin-scrollbar overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr>{["Action","Administrator","Target","Details","Date"].map(x=><th key={x} className="px-5 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{auditLogs.map(log=><tr key={log._id}><td className="px-5 py-4"><span className="font-semibold text-slate-800">{log.action.replaceAll("_"," ")}</span></td><td className="px-5 py-4 text-slate-600">{log.actorEmail}</td><td className="px-5 py-4"><span className="font-medium capitalize">{log.entityType}</span><p className="text-xs text-slate-500">{log.entityId}</p></td><td className="max-w-xs px-5 py-4 text-xs text-slate-500">{log.details && Object.keys(log.details).length ? Object.entries(log.details).map(([key,value])=>`${key}: ${String(value)}`).join(" · ") : "—"}</td><td className="px-5 py-4 text-xs text-slate-500">{date(log.createdAt)}</td></tr>)}</tbody></table>{!auditLogs.length && <p className="p-8 text-center text-sm text-slate-500">{busy?"Loading audit history…":"No administrator actions recorded yet."}</p>}</div><div className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span className="text-xs text-slate-500">25 records per page</span><div className="flex gap-2"><button disabled={auditPage<=1 || busy} onClick={()=>setAuditPage(p=>Math.max(1,p-1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Previous</button><button disabled={auditPage>=auditPages || busy} onClick={()=>setAuditPage(p=>Math.min(auditPages,p+1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Next</button></div></div></div><p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">Audit history records actions from the time this feature is enabled. It does not reconstruct changes made before deployment.</p></>}
        {section === "providers" && <><div><h2 className="text-2xl font-semibold tracking-tight">Provider operations</h2><p className="mt-1 text-sm text-slate-500">Check connectivity and wallet balances for configured providers.</p></div><div className="grid gap-4 md:grid-cols-2">{providers.map(p=><div key={p.provider} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Data provider</p><h3 className="mt-1 text-xl font-semibold">{p.provider==="DATAMINES"?"Data Mines":"Techlink"}</h3></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.ok?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}`}>{p.ok?"Connected":"Unavailable"}</span></div><div className="mt-7 border-t border-slate-100 pt-5"><p className="text-sm text-slate-500">Provider wallet balance</p><p className="mt-1 text-3xl font-semibold">{p.ok && p.balance !== null && p.balance !== undefined ? money(p.balance) : "Not available"}</p>{p.error && <p className="mt-3 text-xs text-rose-600">{p.error}</p>}</div></div>)}</div>{!providers.length && <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">{busy?"Checking providers…":"No provider status available."}</div>}<div className="rounded-2xl border border-amber-100 bg-amber-50 p-5 text-sm leading-6 text-amber-900"><strong>Operational safety:</strong> Do not enable automatic fulfillment until provider credentials, bundle mappings, sandbox behaviour and callback handling have been verified. Never retry an ambiguous submission without reconciling its status first.</div></>}
        {busy && <p className="flex items-center gap-2 text-xs text-slate-400"><RefreshCw size={13} className="animate-spin"/> Updating data…</p>}
        <footer className="border-t border-slate-200 pt-5 text-xs text-slate-400">CelluLite Data administration · Sensitive actions are enforced by the backend.</footer>
      </main>
    </div>
  </div>;
}

function Status({ value }: { value: string }) {
  const normalized = String(value || "UNKNOWN").toUpperCase();
  const good = ["PAID","COMPLETED","ACTIVE","SUCCESS"].includes(normalized);
  const warn = ["PENDING","PROCESSING","NEW","AWAITING_PAYMENT"].includes(normalized);
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${good?"bg-emerald-50 text-emerald-700":warn?"bg-amber-50 text-amber-700":"bg-slate-100 text-slate-600"}`}>{normalized.replaceAll("_"," ")}</span>;
}
