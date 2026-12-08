"use client";

import { CheckoutPage } from "../checkout/checkout-form";

export default function PaymentPage() {
  // Legacy payment URLs now use the same authenticated checkout flow.
  // This prevents the old standalone payment modal from bypassing route guards.
  return <CheckoutPage />;
}
