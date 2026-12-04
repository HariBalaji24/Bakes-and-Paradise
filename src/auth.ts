import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { adminAuthDisabled, authConfig, isAdmin } from "@/auth.config";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { ApiError } from "@/lib/api";

class RateLimited extends CredentialsSignin {
  code = "rate_limited";
}

const loginSchema = z.object({
  email: z.email().max(120).transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(200),
});

// Used when the email doesn't exist, so the response time doesn't reveal valid emails.
let dummyHash: string | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync("not-a-real-password", 12));

/** Google sign-in is offered only once AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET are set. */
export const googleConfigured = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    // Customers. Reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET from the environment.
    Google({
      async profile(p) {
        // Unverified addresses are turned away in the signIn callback; don't store them.
        if (!p.email_verified) return { id: p.sub, email: p.email, name: p.name };
        const email = p.email.toLowerCase();
        const data = { googleId: p.sub, email, name: p.name ?? null, image: p.picture ?? null };
        const existing = await db.customer.findFirst({ where: { OR: [{ googleId: p.sub }, { email }] } });
        const customer = existing
          ? await db.customer.update({ where: { id: existing.id }, data })
          : await db.customer.create({ data });
        return { id: customer.id, email: customer.email, name: customer.name, image: customer.image, role: "customer" };
      },
    }),
    Credentials({
      credentials: { email: { label: "Email" }, password: { label: "Password", type: "password" } },
      async authorize(raw, request) {
        try {
          await rateLimit(request, "login");
        } catch (e) {
          if (e instanceof ApiError) throw new RateLimited();
          throw e;
        }
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const admin = await db.adminUser.findUnique({ where: { email: parsed.data.email } });
        const ok = await bcrypt.compare(parsed.data.password, admin?.passwordHash ?? getDummyHash());
        if (!admin || !ok) return null;
        return { id: admin.id, email: admin.email, name: admin.name, role: "admin" };
      },
    }),
  ],
});

/** For admin route handlers: throws 401 unless an admin (not a customer) is signed in. */
export async function requireAdmin() {
  if (adminAuthDisabled) return { id: "dev-admin", email: "dev mode (no login)", name: null };
  const session = await auth();
  if (!session?.user?.id || !isAdmin(session)) throw new ApiError(401, "Please sign in", "UNAUTHORIZED");
  return session.user;
}

/** The signed-in customer's id, or null for guests and admins. */
export async function currentCustomerId() {
  const session = await auth();
  return session?.user?.role === "customer" ? session.user.id : null;
}
