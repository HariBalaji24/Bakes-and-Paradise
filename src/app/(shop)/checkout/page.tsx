import type { Metadata } from "next";
import Link from "next/link";
import { auth, googleConfigured } from "@/auth";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { PageBand } from "@/components/piping";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const session = await auth();
  const customer = session?.user?.role === "customer" ? session.user : null;

  return (
    <>
      <PageBand
        title="Checkout"
        className="pb-10 sm:pb-14"
        intro={
          customer ? (
            <>Signed in as {customer.email}. This order will appear in your account.</>
          ) : googleConfigured ? (
            <>
              <Link href="/login?next=/checkout" className="pipe-link font-semibold text-cocoa">
                Sign in with Google
              </Link>{" "}
              to keep your orders in one place, or check out as a guest.
            </>
          ) : undefined
        }
      />
      <div className="mx-auto max-w-6xl px-5 pt-6 pb-28 sm:px-8">
        <CheckoutForm defaults={customer ? { customerName: customer.name ?? "", email: customer.email ?? "" } : undefined} />
      </div>
    </>
  );
}
