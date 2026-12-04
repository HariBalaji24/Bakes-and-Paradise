import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { PricingError } from "@/lib/pricing";
import * as Sentry from "@sentry/nextjs";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "ERROR",
    public details?: unknown,
  ) {
    super(message);
  }
}

/** Consistent error shape: { error: { code, message, details?, requestId } } */
export function errorResponse(err: unknown, requestId: string) {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, details: err.details, requestId } },
      { status: err.status },
    );
  }
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of err.issues) fields[i.path.join(".") || "_"] ??= i.message;
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: err.issues[0]?.message ?? "Invalid input", details: fields, requestId } },
      { status: 400 },
    );
  }
  if (err instanceof PricingError) {
    return NextResponse.json({ error: { code: err.code, message: err.message, requestId } }, { status: 422 });
  }
  console.error(`[${requestId}]`, err);
  Sentry.captureException(err, { tags: { requestId } });
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again.", requestId } },
    { status: 500 },
  );
}

type Handler<C> = (req: Request, ctx: C & { requestId: string }) => Promise<Response>;

/** Wraps a route handler with request IDs, timing logs and the error filter. */
export function route<C = unknown>(handler: Handler<C>) {
  return async (req: Request, ctx: C) => {
    const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
    const started = Date.now();
    let res: Response;
    try {
      res = await handler(req, { ...(ctx as C), requestId });
    } catch (err) {
      res = errorResponse(err, requestId);
    }
    res.headers.set("x-request-id", requestId);
    const path = new URL(req.url).pathname;
    console.log(JSON.stringify({ requestId, method: req.method, path, status: res.status, ms: Date.now() - started }));
    return res;
  };
}

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Request body must be JSON", "BAD_JSON");
  }
  return schema.parse(body);
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}
