import type { Metadata } from "next";
import { OrderLookup } from "@/components/order/order-lookup";
import { PageBand } from "@/components/piping";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Enter your order ID and mobile number to see where your cake is.",
  alternates: { canonical: "/track" },
};

export default async function TrackPage(props: PageProps<"/track">) {
  const { order } = await props.searchParams;
  return (
    <>
      <PageBand title="Where’s my cake?" intro="Enter your order ID and the mobile number you ordered with." />
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-28 sm:px-8">
        <OrderLookup initialOrderNumber={typeof order === "string" ? order : ""} />
      </div>
    </>
  );
}
