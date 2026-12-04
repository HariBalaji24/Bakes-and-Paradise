/** Where to send a customer after signing in: same-site paths only, never the admin area or the API. */
export function safeNext(next: unknown, fallback = "/account") {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") && !n.startsWith("/admin") && !n.startsWith("/api") ? n : fallback;
}
