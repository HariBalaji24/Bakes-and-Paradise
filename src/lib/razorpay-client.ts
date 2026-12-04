"use client";

import { api } from "@/lib/fetcher";
import { site } from "@/config/site";

export type PaymentStart = {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  orderNumber: string;
  prefill: { name: string; contact: string; email?: string };
};

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: unknown) => void): void };
  }
}

let loader: Promise<void> | null = null;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  loader ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loader = null;
      reject(new Error("Couldn't load the payment window. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return loader;
}

/**
 * Opens Razorpay Checkout. Resolves "paid" once the server has verified the
 * signature, "dismissed" if the customer closed the window, "failed" otherwise.
 */
export async function payWithRazorpay(p: PaymentStart): Promise<"paid" | "dismissed" | "failed"> {
  await loadCheckout();
  return new Promise((resolve) => {
    let settled = false;
    const done = (v: "paid" | "dismissed" | "failed") => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    const rzp = new window.Razorpay!({
      key: p.keyId,
      order_id: p.razorpayOrderId,
      amount: p.amount,
      currency: p.currency,
      name: site.name,
      description: `Order ${p.orderNumber}`,
      prefill: p.prefill,
      notes: { orderNumber: p.orderNumber },
      theme: { color: "#3B2418" },
      handler: async (r: RazorpayResponse) => {
        try {
          await api("/api/payments/verify", { method: "POST", json: r });
          done("paid");
        } catch {
          // The webhook will still confirm a captured payment.
          done("failed");
        }
      },
      modal: { ondismiss: () => done("dismissed"), confirm_close: true },
    });
    rzp.on("payment.failed", () => {
      /* Razorpay lets the customer retry inside the modal; we only settle on dismiss/success. */
    });
    rzp.open();
  });
}

export const rememberOrderPhone = (orderNumber: string, phone: string) => {
  try {
    sessionStorage.setItem(`cs-order:${orderNumber}`, phone);
  } catch {}
};
export const recallOrderPhone = (orderNumber: string) => {
  try {
    return sessionStorage.getItem(`cs-order:${orderNumber}`);
  } catch {
    return null;
  }
};
