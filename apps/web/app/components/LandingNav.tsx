"use client";

import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { MessageCircle } from "lucide-react";

export function LandingNav() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600">
            <MessageCircle className="h-5 w-5 text-white" />
          </div>
          <span className="font-heading text-xl font-bold tracking-tight text-white">
            SupportCopilot
          </span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          <a href="#features" className="text-sm font-medium text-zinc-400 transition hover:text-white">
            Features
          </a>
          <a href="#how-it-works" className="text-sm font-medium text-zinc-400 transition hover:text-white">
            How it works
          </a>
          <a href="#pricing" className="text-sm font-medium text-zinc-400 transition hover:text-white">
            Pricing
          </a>
          <a href="#why" className="text-sm font-medium text-zinc-400 transition hover:text-white">
            Why us
          </a>
          <a href="#contact" className="text-sm font-medium text-zinc-400 transition hover:text-white">
            Contact
          </a>
          <a href="#chat" className="text-sm font-medium text-zinc-400 transition hover:text-white">
            Ask about product
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <SignedOut>
            <Link
              href="/sign-in"
              className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:shadow-violet-500/40"
            >
              Sign Up
            </Link>
          </SignedOut>
          <SignedIn>
            <Link
              href="/dashboard"
              className="rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:shadow-violet-500/40"
            >
              Dashboard
            </Link>
          </SignedIn>
        </div>
      </div>
    </header>
  );
}
