"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell, CheckCheck, CircleAlert, CircleCheck, Info, Megaphone,
  ShoppingBag, UserRound, ArrowRight, Inbox,
} from "lucide-react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import type { NotificationItem } from "@/app/lib/notifications";
import { authHeaders, getAuthSession } from "@/app/lib/auth";

const kindLabels: Record<NotificationItem["kind"], string> = {
  system: "Service update",
  purchase: "Purchase",
  account: "Account",
  order: "Order",
};

function NotificationIcon({ item }: { item: NotificationItem }) {
  const className = "h-5 w-5";
  if (item.kind === "purchase") return <ShoppingBag className={className} />;
  if (item.kind === "account") return <UserRound className={className} />;
  if (item.kind === "order") return <CircleCheck className={className} />;
  if (item.tone === "amber") return <CircleAlert className={className} />;
  if (item.tone === "green") return <CircleCheck className={className} />;
  if (item.tone === "slate") return <Megaphone className={className} />;
  return <Info className={className} />;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const response = await fetch(`${apiUrl}/api/notifications`, {
        headers: authHeaders(),
        cache: "no-store",
      });
      if (response.status === 401) {
        window.location.replace("/login?next=%2Fnotifications");
        return;
      }
      if (!response.ok) throw new Error("Unable to load notifications");
      const data = await response.json();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
    } catch {
      setNotifications([]);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!getAuthSession()?.token) {
      window.location.replace("/login?next=%2Fnotifications");
      return;
    }
    refresh();
    window.addEventListener("cellulite-notifications-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("cellulite-notifications-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => notification.unread).length,
    [notifications],
  );

  async function markOneAsRead(id: string) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const response = await fetch(`${apiUrl}/api/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
      headers: authHeaders(),
    });
    if (!response.ok) return;
    setNotifications((current) => current.map((item) => item.id === id ? { ...item, unread: false } : item));
  }

  async function markAllAsRead() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const response = await fetch(`${apiUrl}/api/notifications/read-all`, {
      method: "PATCH",
      headers: authHeaders(),
    });
    if (!response.ok) return;
    setNotifications((current) => current.map((item) => ({ ...item, unread: false })));
  }

  return (
    <DashboardShell active="/notifications">
      <div className="mx-auto max-w-4xl space-y-6 pb-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-sky-600">Your account</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Notifications</h1>
            <p className="mt-2 text-sm text-slate-500">Important updates and activity from CelluLite Data.</p>
          </div>
          {unreadCount > 0 ? (
            <button type="button" onClick={markAllAsRead} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700">
              <CheckCheck size={17} /> Mark all as read
            </button>
          ) : null}
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="Your notifications">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><Bell size={17} className="text-sky-600" /> All updates</div>
            <span className="text-xs font-semibold text-slate-400">{unreadCount} unread</span>
          </div>

          {!ready ? (
            <p className="py-16 text-center text-sm text-slate-500" role="status">Loading notifications…</p>
          ) : notifications.length ? (
            <ul className="divide-y divide-slate-100">
              {notifications.map((item) => (
                <li key={item.id} className={`flex gap-3 px-5 py-5 transition ${item.unread ? "bg-sky-50/50" : "bg-white"}`}>
                  <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.tone === "green" ? "bg-emerald-50 text-emerald-700" : item.tone === "amber" ? "bg-amber-50 text-amber-700" : item.tone === "slate" ? "bg-slate-100 text-slate-600" : "bg-sky-50 text-sky-700"}`}>
                    <NotificationIcon item={item} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-extrabold text-slate-900">{item.title}</h2>
                      {item.unread ? <span className="h-2 w-2 rounded-full bg-sky-600" aria-label="Unread" /> : null}
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{item.message}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>{formatDate(item.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{kindLabels[item.kind] || "Update"}</span>
                    </div>
                  </div>
                  {item.unread ? (
                    <button type="button" onClick={() => markOneAsRead(item.id)} className="self-start rounded-lg px-2 py-1 text-xs font-bold text-sky-700 transition hover:bg-sky-100" aria-label={`Mark ${item.title} as read`}>Mark read</button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-6 py-16 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Inbox size={26} /></span>
              <h2 className="mt-4 text-base font-extrabold text-slate-900">You’re all caught up</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">When there’s an update about your account or data orders, it’ll appear here.</p>
              <Link href="/dashboard" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-700 hover:text-sky-900">Back to dashboard <ArrowRight size={16} /></Link>
            </div>
          )}
        </section>
        <p className="text-center text-xs text-slate-400">Notifications are securely associated with your account.</p>
      </div>
    </DashboardShell>
  );
}
