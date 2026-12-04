import { whatsappLink } from "@/config/site";
import { formatINR } from "@/lib/money";

export type OrderNotice = {
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string | null;
  fulfilment: "DELIVERY" | "PICKUP";
  address: string | null;
  deliveryDate: string;
  timeSlot: string;
  paymentMethod: "ONLINE" | "COD";
  paymentStatus: string;
  notes: string | null;
  items: {
    name: string;
    options: { type: string; label: string }[];
    message: string | null;
    notes: string | null;
    quantity: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
};

export function orderSummaryText(o: OrderNotice) {
  const items = o.items
    .map((i) => {
      const opts = i.options.map((x) => x.label).join(", ");
      return `• ${i.quantity} × ${i.name}${opts ? ` (${opts})` : ""}${i.message ? ` – "${i.message}"` : ""} = ${formatINR(i.lineTotal)}${
        i.notes ? `\n   Note: ${i.notes}` : ""
      }`;
    })
    .join("\n");
  return [
    `New order ${o.orderNumber}`,
    `${o.customerName} · ${o.phone}`,
    o.fulfilment === "DELIVERY" ? `Delivery to: ${o.address}` : "Pickup",
    `${o.deliveryDate}, ${o.timeSlot}`,
    "",
    items,
    "",
    `Total: ${formatINR(o.total)} (${o.paymentMethod === "COD" ? "Cash on Delivery" : `Online – ${o.paymentStatus}`})`,
    o.notes ? `Notes: ${o.notes}` : "",
  ]
    .join("\n")
    .trim();
}

/** wa.me link that opens WhatsApp with the order pre-filled, addressed to the owner. */
export function ownerWhatsAppLink(o: OrderNotice) {
  return whatsappLink(orderSummaryText(o));
}
