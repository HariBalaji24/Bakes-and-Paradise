import { OrderDetail } from "@/components/admin/order-detail";

export const metadata = { title: "Order" };

export default async function AdminOrderPage(props: PageProps<"/admin/orders/[id]">) {
  const { id } = await props.params;
  return <OrderDetail id={id} />;
}
