import { Suspense } from "react";
import { OrdersTable } from "@/components/admin/orders-table";

export const metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersTable />
    </Suspense>
  );
}
