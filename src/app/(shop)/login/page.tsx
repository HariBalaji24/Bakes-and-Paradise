import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, googleConfigured } from "@/auth";
import { PageBand } from "@/components/piping";
import { safeNext } from "@/lib/safe-next";
import { googleSignIn } from "./actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

// Auth.js sends errors here as ?error=<code>.
const ERRORS: Record<string, string> = {
  AccessDenied: "That Google account doesn't have a verified email address, so we couldn't sign you in.",
  Configuration: "Sign-in isn't available right now. Please try again later, or check out as a guest.",
};

export default async function LoginPage(props: PageProps<"/login">) {
  const { next, error } = await props.searchParams;
  const to = safeNext(next);
  const session = await auth();
  if (session?.user?.role === "customer") redirect(to);

  const message = typeof error === "string" ? (ERRORS[error] ?? "Something went wrong while signing in. Please try again.") : null;

  return (
    <>
      <PageBand title="Sign in" intro="Keep your orders in one place and check out faster next time." />
      <div className="mx-auto max-w-7xl px-5 pt-12 pb-28 sm:px-8">
        <div className="max-w-md">
          {message && (
            <p role="alert" className="mb-6 rounded-2xl bg-blush px-5 py-4 text-cocoa">
              {message}
            </p>
          )}

          {googleConfigured ? (
            <form action={googleSignIn}>
              <input type="hidden" name="next" value={to} />
              <button
                type="submit"
                className="inline-flex h-13 w-full items-center justify-center gap-3 rounded-full border border-cocoa/20 bg-card px-7 text-base font-semibold text-cocoa shadow-[var(--shadow-soft)] transition-colors hover:bg-cream-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-ink"
              >
                <GoogleMark />
                Continue with Google
              </button>
            </form>
          ) : (
            <p className="rounded-2xl bg-cream-deep px-5 py-4 text-cocoa-soft">Google sign-in isn’t set up yet. You can still order as a guest.</p>
          )}

          <p className="mt-6 text-sm text-cocoa-soft">
            We only use your name and email from Google, to fill in checkout and show your orders. No account?{" "}
            <Link href="/menu" className="pipe-link font-semibold text-cocoa">
              Order as a guest
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
