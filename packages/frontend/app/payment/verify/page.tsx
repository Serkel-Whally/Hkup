"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { authHeaders, clearAuthSession, getAuthSession } from "@/app/lib/auth";

function PaymentVerificationContent() {
  const params = useSearchParams();
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your payment securely...");
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const reference = params.get("reference") || params.get("trxref");

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!getAuthSession()?.token) {
        router.replace(`/login?next=${encodeURIComponent("/payment/verify" + window.location.search)}`);
        return;
      }
      if (!reference) {
        setState("error");
        setMessage("No payment reference was returned. Check your transactions before trying again.");
        return;
      }

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
        const response = await fetch(`${apiUrl}/api/payments/paystack/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ reference }),
        });
        if (response.status === 401) {
          clearAuthSession();
          router.replace(`/login?next=${encodeURIComponent("/payment/verify" + window.location.search)}`);
          return;
        }
        const result = await response.json();
        if (!response.ok || result.order?.paymentStatus !== "PAID") {
          throw new Error(result.error || "Payment is not confirmed yet. Please check your transactions.");
        }
        if (active) {
          setState("success");
          setMessage("Your payment is confirmed. Your data order is awaiting fulfilment.");
        }
      } catch (error) {
        if (active) {
          setState("error");
          setMessage(error instanceof Error ? error.message : "We could not verify the payment yet.");
        }
      }
    }
    void verify();
    return () => { active = false; };
  }, [reference, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <div className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full ${state === "success" ? "bg-emerald-100 text-emerald-700" : state === "error" ? "bg-rose-100 text-rose-700" : "bg-sky-100 text-sky-700"}`}>
          {state === "loading" ? <span className="h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent" /> : state === "success" ? "✓" : "!"}
        </div>
        <h1 className="text-xl font-bold text-slate-900">{state === "success" ? "Payment confirmed" : state === "error" ? "Payment not confirmed" : "Checking payment"}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600" role="status">{message}</p>
        {state !== "loading" ? (
          <div className="mt-6 flex flex-col gap-3">
            {state === "success" && reference ? <Link className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white" href={`/transactions/${encodeURIComponent(reference)}`}>View order</Link> : null}
            <Link className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700" href="/transactions">Go to transactions</Link>
            {state === "error" ? <button className="text-sm font-semibold text-blue-700" onClick={() => window.location.reload()}>Try verification again</button> : null}
          </div>
        ) : null}
      </section>
    </main>
  );
}

export default function PaymentVerificationPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center">Checking payment...</main>}><PaymentVerificationContent /></Suspense>;
}
