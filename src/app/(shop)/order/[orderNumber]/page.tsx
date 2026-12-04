import type { Metadata } from "next";
import { OrderLookup } from "@/components/order/order-lookup";
import { PageBand } from "@/components/piping";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage(props: PageProps<"/order/[orderNumber]">) {
  const { orderNumber } = await props.params;
  const { placed } = await props.searchParams;
  const num = decodeURIComponent(orderNumber).toUpperCase();

  return (
    <>
      {placed ? (
        <PageBand
          tone="gold"
          title="Thank you! Your order is in."
          intro={
            <>
              Your order ID is <span className="tabular font-semibold text-cocoa">{num}</span>. Keep it handy to track your order. We’ll call you if we need anything.
            </>
          }
        />
      ) : (
        <PageBand title={`Order ${num}`} intro="Here’s where your order is." />
      )}
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-28 sm:px-8">
        <OrderLookup fixedOrderNumber={num} />
      </div>
    </>
  );
}
