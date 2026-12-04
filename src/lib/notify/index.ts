import "server-only";
import { emailChannel } from "./email";
import type { OrderNotice } from "./format";

export type { OrderNotice } from "./format";
export { orderSummaryText, ownerWhatsAppLink } from "./format";

/**
 * A channel delivers order events. To add WhatsApp Cloud API later, write a
 * channel with this shape (e.g. ./whatsapp-cloud.ts) and add it to CHANNELS.
 */
export interface NotificationChannel {
  name: string;
  enabled(): boolean;
  orderPlaced(order: OrderNotice): Promise<void>;
}

const CHANNELS: NotificationChannel[] = [emailChannel];

/** Never throws: a failed notification must not fail an order. */
export async function notifyOrderPlaced(order: OrderNotice) {
  await Promise.all(
    CHANNELS.filter((c) => c.enabled()).map((c) =>
      c.orderPlaced(order).catch((err) => console.error(`[notify:${c.name}] ${order.orderNumber}`, err)),
    ),
  );
}
