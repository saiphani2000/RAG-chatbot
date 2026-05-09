"use client";

import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";

export function LandingBottomCTA() {
  return (
    <section className="border-t border-white/5 bg-gradient-to-b from-violet-950/30 to-transparent py-24 md:py-32">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
          Ready to scale support without scaling headcount?
        </h2>
        <p className="mt-6 text-lg text-zinc-400">
          Sign up, add your content, and embed the widget. No credit card required.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <SignedOut>
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-violet-500/30 transition hover:shadow-violet-500/40"
            >
              Create account
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/sign-in"
              className="rounded-xl border border-zinc-600 px-8 py-4 text-base font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white"
            >
              Sign In
            </Link>
          </SignedOut>
          <SignedIn>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-violet-500/30 transition hover:shadow-violet-500/40"
            >
              Go to Dashboard
              <ArrowRight className="h-5 w-5" />
            </Link>
          </SignedIn>
        </div>
      </div>
    </section>
  );
}
