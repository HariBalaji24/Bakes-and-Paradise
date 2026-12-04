import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Rosette } from "@/components/piping";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-blush px-5 text-center text-cocoa">
      <div>
        <Rosette className="mx-auto size-24" />
        <h1 className="mt-6 text-5xl font-semibold tracking-tight sm:text-7xl">This page has been eaten</h1>
        <p className="mx-auto mt-4 text-lg text-cocoa-soft">The link may be old, or the item is no longer on the menu.</p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          <Link href="/menu" className="inline-flex h-13 items-center gap-2 rounded-full bg-cocoa px-7 font-semibold text-cream">
            See the menu <ArrowRight className="size-4" />
          </Link>
          <Link href="/" className="pipe-link font-semibold">
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
