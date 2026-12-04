import "server-only";
import { Resend } from "resend";
import { site } from "@/config/site";
import { formatINR } from "@/lib/money";
import type { NotificationChannel } from "./index";
import { orderSummaryText, ownerWhatsAppLink, type OrderNotice } from "./format";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function itemsTable(o: OrderNotice) {
  const rows = o.items
    .map(
      (i) => `<tr>
  <td style="padding:8px 0;border-bottom:1px solid #eee">${i.quantity} × ${esc(i.name)}<br/><span style="color:#7a6a60;font-size:13px">${esc(
        i.options.map((x) => x.label).join(", "),
      )}${i.message ? ` · “${esc(i.message)}”` : ""}${i.notes ? `<br/>Note: ${esc(i.notes)}` : ""}</span></td>
  <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${formatINR(i.lineTotal)}</td></tr>`,
    )
    .join("");
  const line = (label: string, v: string, bold = false) =>
    `<tr><td style="padding:4px 0;${bold ? "font-weight:700" : ""}">${label}</td><td style="padding:4px 0;text-align:right;${bold ? "font-weight:700" : ""}">${v}</td></tr>`;
  return `<table width="100%" style="border-collapse:collapse;font-size:15px">${rows}
${line("Subtotal", formatINR(o.subtotal))}
${o.discount ? line("Discount", `−${formatINR(o.discount)}`) : ""}
${line("Delivery", o.deliveryFee ? formatINR(o.deliveryFee) : "Free")}
${line("Total", formatINR(o.total), true)}</table>`;
}

function layout(title: string, body: string) {
  return `<div style="background:#FBF5EC;padding:24px;font-family:Inter,Arial,sans-serif;color:#3B2418">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;padding:28px">
<h1 style="font-family:Georgia,serif;font-size:24px;margin:0 0 16px">${title}</h1>${body}
<p style="color:#7a6a60;font-size:13px;margin-top:24px">${site.name} · ${site.phoneDisplay}</p></div></div>`;
}

export const emailChannel: NotificationChannel = {
  name: "email",
  enabled: () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
  async orderPlaced(o) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.EMAIL_FROM!;
    const owner = process.env.OWNER_EMAIL;
    const when = `${o.deliveryDate}, ${o.timeSlot}`;
    const jobs: Promise<unknown>[] = [];

    if (owner) {
      jobs.push(
        resend.emails.send({
          from,
          to: owner,
          subject: `New order ${o.orderNumber} – ${formatINR(o.total)}`,
          text: orderSummaryText(o),
          html: layout(
            `New order ${esc(o.orderNumber)}`,
            `<p><b>${esc(o.customerName)}</b> · ${esc(o.phone)}${o.email ? ` · ${esc(o.email)}` : ""}<br/>
${o.fulfilment === "DELIVERY" ? `Delivery to ${esc(o.address ?? "")}` : "Pickup"}<br/>${esc(when)}<br/>
Payment: ${o.paymentMethod === "COD" ? "Cash on Delivery" : `Online (${o.paymentStatus})`}</p>
${o.notes ? `<p>Notes: ${esc(o.notes)}</p>` : ""}${itemsTable(o)}
<p style="margin-top:20px"><a href="${ownerWhatsAppLink(o)}" style="background:#25D366;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none">Open in WhatsApp</a>
&nbsp;<a href="https://wa.me/91${o.phone}" style="color:#3B2418">Message customer</a></p>`,
          ),
        }),
      );
    }

    if (o.email) {
      jobs.push(
        resend.emails.send({
          from,
          to: o.email,
          subject: `Your ${site.name} order ${o.orderNumber}`,
          html: layout(
            `Thank you, ${esc(o.customerName.split(" ")[0])}!`,
            `<p>We've received your order <b>${esc(o.orderNumber)}</b> for <b>${esc(when)}</b> (${o.fulfilment === "DELIVERY" ? "delivery" : "pickup"}).</p>
${itemsTable(o)}
<p style="margin-top:20px"><a href="${site.url}/track?order=${encodeURIComponent(o.orderNumber)}" style="background:#3B2418;color:#FBF5EC;padding:10px 16px;border-radius:999px;text-decoration:none">Track your order</a></p>`,
          ),
        }),
      );
    }

    const results = await Promise.allSettled(jobs);
    for (const r of results) if (r.status === "rejected") console.error("[email]", r.reason);
  },
};
