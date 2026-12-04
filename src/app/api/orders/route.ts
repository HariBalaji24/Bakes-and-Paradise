import { after, NextResponse } from "next/server";
import { currentCustomerId } from "@/auth";
import { parseJson, route } from "@/lib/api";
import { createOrder, toNotice } from "@/lib/orders";
import { notifyOrderPlaced, ownerWhatsAppLink } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validators";

// Creates an order. The client sends only product IDs, options and quantities:
// every price, discount, delivery fee and total is recalculated here.
export const POST = route(async (req) => {
  await rateLimit(req, "checkout");
  const input = await parseJson(req, checkoutSchema);
  const { order, payment } = await createOrder(input, await currentCustomerId());

  // COD orders are confirmed now, so tell the owner now. ONLINE orders notify once paid.
  if (order.paymentMethod === "COD") after(() => notifyOrderPlaced(toNotice(order)));

  return NextResponse.json(
    {
      orderNumber: order.orderNumber,
      total: order.total,
      paymentMethod: order.paymentMethod,
      payment,
      whatsappLink: order.paymentMethod === "COD" ? ownerWhatsAppLink(toNotice(order)) : null,
    },
    { status: 201 },
  );
});
