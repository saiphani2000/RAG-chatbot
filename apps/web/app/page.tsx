import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <h1 className="text-4xl font-bold bg-gradient-to-r from-violet-400 to-purple-600 bg-clip-text text-transparent mb-4">
        SupportCopilot
      </h1>
      <p className="text-zinc-400 mb-8 text-center max-w-md">
        AI-powered support chatbot with RAG, citations, and escalation handling.
      </p>
      <SignedOut>
        <div className="flex gap-4">
          <Link
            href="/sign-in"
            className="px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium transition"
          >
            Sign In
          </Link>
          <Link
            href="/sign-up"
            className="px-6 py-3 rounded-lg border border-zinc-600 hover:border-violet-500 text-zinc-300 hover:text-white font-medium transition"
          >
            Sign Up
          </Link>
        </div>
      </SignedOut>
      <SignedIn>
        <Link
          href="/dashboard"
          className="px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium transition"
        >
          Go to Dashboard
        </Link>
      </SignedIn>
    </div>
  );
}
