import { NextResponse } from "next/server";
import { parseJson, route } from "@/lib/api";
import { quoteCart } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { quoteSchema } from "@/lib/validators";

// Server-side price check for the cart and checkout pages.
export const POST = route(async (req) => {
  await rateLimit(req, "public");
  const input = await parseJson(req, quoteSchema);
  const quote = await quoteCart(input);
  return NextResponse.json({ quote });
});
