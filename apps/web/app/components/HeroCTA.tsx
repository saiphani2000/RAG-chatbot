"use client";

import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";

export function HeroCTA() {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
      <SignedOut>
        <Link
          href="/sign-up"
          className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-violet-500/30 transition hover:shadow-violet-500/40"
        >
          Get started free
          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
        </Link>
        <Link
          href="/sign-in"
          className="rounded-xl border border-zinc-600 bg-zinc-900/50 px-8 py-4 text-base font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white"
        >
          Sign In
        </Link>
      </SignedOut>
      <SignedIn>
        <Link
          href="/dashboard"
          className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-violet-500/30 transition hover:shadow-violet-500/40"
        >
          Open Dashboard
          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
        </Link>
      </SignedIn>
    </div>
  );
}
