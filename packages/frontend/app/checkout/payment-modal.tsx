"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Lock,
  Loader,
  WalletCards,
  CreditCard,
  Smartphone,
  CheckCircle,
} from "lucide-react";
import { toast } from "sonner";
import { authHeaders } from "@/app/lib/auth";

const NETWORKS = [
  { id: "mtn", name: "MTN", logo: "/mtn.svg" },
  { id: "telecel", name: "Telecel", logo: "/Telecel_Group.png" },
  { id: "airtel", name: "AirtelTigo", logo: "/airtel.svg" },
];

const getNetworkMeta = (networkId: string | null) =>
  NETWORKS.find((network) => network.id === networkId) ?? { id: "", name: "N/A", logo: "/mtn.svg" };

type PaymentModalProps = {
  network: string | null;
  bundleId: string | null;
  size: string | null;
  validity: string | null;
  price: string | null;
  recipient: string;
  promoCode?: string;
  onClose?: () => void;
};

export function PaymentModal({
  network,
  bundleId,
  size,
  validity,
  price,
  recipient,
  promoCode,
  onClose,
}: PaymentModalProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "mobile" | "wallet">("card");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");
  const idempotencyKey = useRef<string | null>(null);

  const networkMeta = useMemo(() => getNetworkMeta(network), [network]);
  useEffect(() => {
    let active = true;
    const loadWalletBalance = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/wallets`, {
          headers: authHeaders(),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (active) setWalletBalance(Number(data.balance || 0));
      } catch {
        if (active) setWalletBalance(null);
      }
    };
    void loadWalletBalance();
    return () => { active = false; };
  }, []);


  const amount = Number.isFinite(Number(price?.replace(/[^0-9.]/g, ''))) ? Number(price?.replace(/[^0-9.]/g, '')) : 0;

  const canSubmit = amount > 0;

  // Create order in backend when initiating payment
  const createOrder = async () => {
    try {
      const orderData = {
        bundleId: bundleId,
        network: network,
        bundleSize: size,
        validity: validity,
        recipientPhone: recipient,
        currency: "GHS",
        paymentStatus: "PENDING",
        orderStatus: "AWAITING_PAYMENT",
        paymentMethod: paymentMethod === "mobile" ? "Mobile Money" : "Card",
        paymentProvider: "Paystack",
        promoCode: promoCode || null,
        idempotencyKey: idempotencyKey.current,
      };

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...authHeaders(),
      };
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/orders`,
        {
          method: "POST",
          headers,
          body: JSON.stringify(orderData),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to create order");
      }

      const createdOrder = await response.json();
      return createdOrder.order;
    } catch (error) {
      console.error("Error creating order:", error);
      throw error;
    }
  };

  const handlePayment = async () => {
    try {
      if (!canSubmit) {
        toast.error("This bundle price is unavailable. Please choose the bundle again.");
        return;
      }

      setLoading(true);
      setSubmitError("");

      idempotencyKey.current = idempotencyKey.current || (window.crypto?.randomUUID?.() ?? `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`);
      if (paymentMethod === "wallet") {
        const walletResponse = await fetch(`${apiUrl}/api/wallets/purchase`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ bundleId, recipientPhone: recipient, idempotencyKey: idempotencyKey.current }),
        });
        const walletResult = await walletResponse.json();
        if (!walletResponse.ok) throw new Error(walletResult.error || "Unable to complete wallet purchase.");
        toast.success("Wallet payment successful. Your order has been created.");
        router.push("/transactions");
        return;
      }
      const order = await createOrder();
      if (!order?.orderId || !Number.isFinite(Number(order.amount)) || Number(order.amount) <= 0) {
        throw new Error("The order could not be priced securely. Please try again.");
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const initializeResponse = await fetch(`${apiUrl}/api/payments/paystack/initialize`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ orderId: order.orderId }),
      });
      const initialized = await initializeResponse.json();
      const authorizationUrl = initialized.data?.authorization_url;
      if (!initializeResponse.ok || !authorizationUrl) {
        throw new Error(initialized.error || "Unable to start secure payment.");
      }

      window.location.assign(authorizationUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Payment failed. Please try again.";
      setSubmitError(message);
      toast.error(message);
      setLoading(false);
    }
  };

  const close = useMemo(() => onClose ?? (() => router.back()), [onClose, router]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Complete your payment"
      onClick={close}
      className="fixed inset-0 z-50 flex items-end overflow-hidden bg-black/40 sm:items-center sm:justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-full sm:h-auto sm:max-w-md sm:rounded-[20px]"
      >
        {/* Modal Card - Full screen on mobile, overlay on desktop */}
        <div className="flex h-full sm:max-h-[90vh] flex-col overflow-hidden rounded-t-[28px] sm:rounded-[20px] bg-white">
          {/* Header */}
          <header className="shrink-0 border-b border-slate-100 bg-white px-4 pt-2 sm:px-6 sm:pt-4">
            <div className="mx-auto mb-1 flex h-1 w-10 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />
            <div className="flex h-14 items-center justify-between">
              <button
                type="button"
                onClick={close}
                aria-label="Go back"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                <ArrowLeft size={24} strokeWidth={2.5} className="text-slate-900" />
              </button>
              <h1 className="text-[18px] sm:text-[20px] font-semibold tracking-[-0.02em] text-slate-900">
                Complete Payment
              </h1>
              <div className="w-11" />
            </div>
          </header>

          {/* Main Content - Scrollable on mobile */}
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto w-full max-w-md space-y-5 px-4 py-5 sm:px-6">
              {/* Order Summary Card */}
              <section className="rounded-[18px] border border-slate-200 bg-slate-50 p-4 shadow-sm">
                <h2 className="mb-4 text-[15px] font-semibold tracking-[-0.02em] text-slate-900">
                  Order Summary
                </h2>

                {/* Network & Bundle */}
                <div className="mb-4 flex items-center gap-3 rounded-[16px] bg-white p-3 border border-slate-100">
                  <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
                    <Image
                      src={networkMeta.logo}
                      alt={networkMeta.name}
                      width={40}
                      height={40}
                      className="object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] text-slate-500">Network</p>
                    <p className="text-[15px] font-semibold text-slate-900">
                      {networkMeta.name}
                    </p>
                  </div>
                </div>

                {/* Bundle Details Grid */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-[12px] bg-white p-3 border border-slate-100">
                    <p className="text-[12px] text-slate-500 mb-1">Size</p>
                    <p className="text-[15px] font-semibold text-slate-900">{size}</p>
                  </div>
                  <div className="rounded-[12px] bg-white p-3 border border-slate-100">
                    <p className="text-[12px] text-slate-500 mb-1">Validity</p>
                    <p className="text-[13px] font-semibold text-slate-900 line-clamp-1">
                      {validity}
                    </p>
                  </div>
                </div>

                {/* Recipient & Price */}
                <div className="space-y-3">
                  <div className="rounded-[12px] bg-white p-3 border border-slate-100">
                    <p className="text-[12px] text-slate-500 mb-1">Recipient</p>
                    <p className="text-[15px] font-semibold text-slate-900 font-mono">{recipient}</p>
                  </div>
                  <div className="flex items-center justify-between rounded-[12px] bg-white p-3 border border-slate-100">
                    <span className="text-[13px] text-slate-600">Total Amount</span>
                    <span className="text-[18px] font-bold text-slate-900">{price}</span>
                  </div>
                </div>
              </section>

              {/* Payment Method Selection */}
              <section>
                <h3 className="mb-3 text-[15px] font-semibold tracking-[-0.02em] text-slate-900">
                  Payment Method
                </h3>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => { idempotencyKey.current = null; setPaymentMethod("card"); }}
                    className={`w-full rounded-[14px] border-2 p-4 text-left transition-all ${
                      paymentMethod === "card"
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                          paymentMethod === "card"
                            ? "border-blue-500 bg-blue-500"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {paymentMethod === "card" && (
                          <CheckCircle size={20} className="text-white" strokeWidth={3} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-slate-900 flex items-center gap-2">
                          <CreditCard size={18} />
                          Card Payment
                        </p>
                        <p className="text-[13px] text-slate-500">
                          Pay with debit or credit card
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => { idempotencyKey.current = null; setPaymentMethod("mobile"); }}
                    className={`w-full rounded-[14px] border-2 p-4 text-left transition-all ${
                      paymentMethod === "mobile"
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                          paymentMethod === "mobile"
                            ? "border-blue-500 bg-blue-500"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {paymentMethod === "mobile" && (
                          <CheckCircle size={20} className="text-white" strokeWidth={3} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-slate-900 flex items-center gap-2">
                          <Smartphone size={18} />
                          Mobile Money
                        </p>
                        <p className="text-[13px] text-slate-500">
                          Pay using MTN MoMo or Telecel Cash
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => { idempotencyKey.current = null; setPaymentMethod("wallet"); }}
                    className={`w-full rounded-[14px] border-2 p-4 text-left transition-all ${
                      paymentMethod === "wallet"
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                        paymentMethod === "wallet" ? "border-blue-500 bg-blue-500" : "border-slate-300 bg-white"
                      }`}>
                        {paymentMethod === "wallet" && <CheckCircle size={20} className="text-white" strokeWidth={3} />}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-slate-900 flex items-center gap-2">
                          <WalletCards size={18} /> CelluLite Wallet
                        </p>
                        <p className="text-[13px] text-slate-500">
                          {walletBalance === null ? "Check your available wallet balance" : `Available: GH₵ ${walletBalance.toFixed(2)}`}
                        </p>
                        {walletBalance !== null && walletBalance < amount && (
                          <p className="mt-1 text-xs font-medium text-amber-700">Not enough funds for this purchase. Fund your wallet first.</p>
                        )}
                      </div>
                    </div>
                  </button>
                </div>
              </section>

              {/* Security Info */}
              <div className="flex items-center gap-2 rounded-[12px] bg-emerald-50 px-3 py-2.5 border border-emerald-100">
                <Lock size={16} className="text-emerald-600 shrink-0" />
                <p className="text-[12px] text-emerald-700">
                  Your payment information is secure and encrypted with SSL
                </p>
              </div>

              {/* Error Message */}
              {submitError && (
                <div className="rounded-[12px] border border-red-200 bg-red-50 px-3 py-2.5">
                  <p className="text-[13px] text-red-700" role="alert">
                    {submitError}
                  </p>
                </div>
              )}
            </div>
          </main>

          {/* Footer Buttons - Fixed at bottom, full width on mobile */}
          <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-4">
            <button
              type="button"
              onClick={handlePayment}
              disabled={loading || !canSubmit}
              className={`w-full rounded-[12px] px-6 py-3 font-semibold text-[15px] transition-all flex items-center justify-center gap-2 ${
                loading || !canSubmit
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-blue-600 text-white hover:bg-blue-700 active:scale-95"
              }`}
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <Loader size={18} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Lock size={18} />
                  {paymentMethod === "wallet" ? `Pay ${price} from wallet` : `Pay ${price}`}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
