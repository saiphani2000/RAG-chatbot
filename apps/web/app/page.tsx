"use client";

import Link from "next/link";
import Image from "next/image";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import {
  MessageCircle,
  BookOpen,
  Zap,
  BarChart3,
  Shield,
  Users,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Phone,
  Mail,
} from "lucide-react";

function Nav() {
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

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-zinc-100">
      <Nav />

      {/* Hero */}
      <section className="relative overflow-hidden pt-28 pb-24 md:pt-36 md:pb-32">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(139,92,246,0.25),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_80%_50%,rgba(217,70,239,0.12),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_20%_80%,rgba(59,130,246,0.1),transparent)]" />
        <div className="relative mx-auto max-w-5xl px-6 text-center">
          <div className="mb-6 flex justify-center">
            <Image
              src="https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=320&h=320&fit=crop"
              alt="Falcon — fast, precise support"
              width={160}
              height={160}
              className="rounded-2xl object-cover ring-2 ring-white/10 shadow-xl"
            />
          </div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-sm font-medium text-violet-300">
            <Sparkles className="h-4 w-4" />
            AI that actually knows your content
          </div>
          <h1 className="font-heading text-4xl font-bold leading-[1.1] tracking-tight text-white md:text-6xl lg:text-7xl">
            Support that scales.
            <br />
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-blue-400 bg-clip-text text-transparent">
              Without the guesswork.
            </span>
          </h1>
          <p className="mx-auto mt-8 max-w-2xl text-lg text-zinc-400 md:text-xl">
            Put an AI assistant on your site in minutes. It answers from your docs, website, and FAQs—cites every source—and hands off to a human when needed. One embed. Full control.
          </p>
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
        </div>
      </section>

      {/* Social proof / one-liner */}
      <section className="border-y border-white/5 bg-white/[0.02] py-8">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <p className="font-heading text-lg font-semibold text-zinc-300 md:text-xl">
            Your content. Your answers. Citations for every reply. Human handoff in one click.
          </p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-24 py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            Everything you need to support customers 24/7
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-zinc-400">
            Train the AI on your knowledge base. Embed the widget. Escalate when it can’t help. Reply from your dashboard.
          </p>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: BookOpen,
                title: "Knowledge base",
                desc: "Add documents, crawl your website, or paste FAQ pairs. The AI answers only from what you provide—no hallucination.",
              },
              {
                icon: MessageCircle,
                title: "Embeddable widget",
                desc: "One snippet on your site. Floating button or inline panel. Works on any stack—HTML, React, WordPress.",
              },
              {
                icon: Users,
                title: "Human handoff",
                desc: "“Talk to a human” triggers Slack and email alerts. You reply in the same thread; the visitor sees it live.",
              },
              {
                icon: Zap,
                title: "Citations & confidence",
                desc: "Every answer links to the source. Low-confidence replies prompt for human connection instead of guessing.",
              },
              {
                icon: BarChart3,
                title: "Analytics that matter",
                desc: "Deflection rate, top unanswered questions, leads captured, and estimated hours saved—so you can prove ROI.",
              },
              {
                icon: Shield,
                title: "Enterprise-ready",
                desc: "Strict or flexible answer modes, domain allowlist, PII redaction, and configurable data retention.",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-white/10 bg-white/[0.02] p-8 transition hover:border-violet-500/30 hover:bg-white/[0.04]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-400 transition group-hover:from-violet-500/30 group-hover:to-fuchsia-500/30">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-heading text-xl font-semibold text-white">{f.title}</h3>
                <p className="mt-3 text-zinc-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 border-t border-white/5 bg-[#0d0d12] py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            How it works
          </h2>
          <p className="mt-4 max-w-xl text-lg text-zinc-400">
            Three steps from signup to a live assistant on your site.
          </p>
          <div className="mt-16 grid gap-12 md:grid-cols-3">
            {[
              { step: "01", title: "Add your content", detail: "Upload docs, add a website URL to crawl, or create FAQ items. We chunk and index everything for fast retrieval." },
              { step: "02", title: "Embed the widget", detail: "Copy one snippet from Settings and paste it before </body> on your site. The chat appears as a floating button or inline panel." },
              { step: "03", title: "Handle escalations", detail: "When someone asks for a human, you get Slack/email and can reply directly in the conversation from your dashboard." },
            ].map((s) => (
              <div key={s.step} className="relative">
                <span className="font-heading text-6xl font-bold text-white/5">{s.step}</span>
                <h3 className="mt-2 font-heading text-xl font-semibold text-white">{s.title}</h3>
                <p className="mt-3 text-zinc-400">{s.detail}</p>
                {s.step !== "03" && (
                  <div className="absolute -right-6 top-8 hidden text-zinc-600 md:block">
                    <ArrowRight className="h-8 w-8" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-24 border-t border-white/5 bg-[#0d0d12] py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            Simple pricing that scales with you
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-zinc-400">
            Start from $2/mo, upgrade when you need more. No hidden fees.
          </p>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {/* Starter */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8">
              <h3 className="font-heading text-xl font-semibold text-white">Starter</h3>
              <p className="mt-2 text-zinc-400">Try everything. Perfect for small sites and side projects.</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-heading text-4xl font-bold text-white">$2</span>
                <span className="text-zinc-500">/month</span>
              </div>
              <ul className="mt-8 space-y-4 text-sm text-zinc-300">
                <li className="flex items-center gap-2">1 organization</li>
                <li className="flex items-center gap-2">Up to 3 knowledge sources</li>
                <li className="flex items-center gap-2">500 conversations / month</li>
                <li className="flex items-center gap-2">Widget + citations + escalation</li>
                <li className="flex items-center gap-2">Slack & email notifications</li>
              </ul>
              <Link
                href="/sign-up"
                className="mt-8 block w-full rounded-xl border border-zinc-600 py-3 text-center text-sm font-medium text-white transition hover:border-violet-500 hover:bg-white/5"
              >
                Get started
              </Link>
            </div>

            {/* Pro — highlighted */}
            <div className="relative rounded-2xl border-2 border-violet-500/50 bg-gradient-to-b from-violet-500/10 to-transparent p-8 shadow-lg shadow-violet-500/10">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-semibold text-white">
                Most popular
              </div>
              <h3 className="font-heading text-xl font-semibold text-white">Pro</h3>
              <p className="mt-2 text-zinc-400">For growing teams. Start with a 14-day free trial—no card required.</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-heading text-4xl font-bold text-white">$50</span>
                <span className="text-zinc-500">/month</span>
              </div>
              <p className="mt-2 text-sm text-emerald-400">Save 2 months — $500/year when billed annually</p>
              <ul className="mt-8 space-y-4 text-sm text-zinc-300">
                <li className="flex items-center gap-2">Everything in Starter</li>
                <li className="flex items-center gap-2">Unlimited sources & conversations</li>
                <li className="flex items-center gap-2">Full analytics & deflection metrics</li>
                <li className="flex items-center gap-2">Webhooks (Zapier, Zendesk)</li>
                <li className="flex items-center gap-2">Domain allowlist & data retention</li>
                <li className="flex items-center gap-2">Priority email support</li>
              </ul>
              <Link
                href="/sign-up"
                className="mt-8 block w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:shadow-violet-500/40"
              >
                Start 14-day free trial
              </Link>
            </div>

            {/* Business */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8">
              <h3 className="font-heading text-xl font-semibold text-white">Business</h3>
              <p className="mt-2 text-zinc-400">For larger teams. Custom limits and usage-based add-ons available.</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-heading text-4xl font-bold text-white">Custom</span>
              </div>
              <ul className="mt-8 space-y-4 text-sm text-zinc-300">
                <li className="flex items-center gap-2">Everything in Pro</li>
                <li className="flex items-center gap-2">Multiple organizations</li>
                <li className="flex items-center gap-2">SSO & advanced security</li>
                <li className="flex items-center gap-2">SLA & dedicated support</li>
                <li className="flex items-center gap-2">Custom integrations</li>
              </ul>
              <a
                href="#contact"
                className="mt-8 block w-full rounded-xl border border-zinc-600 py-3 text-center text-sm font-medium text-white transition hover:border-violet-500 hover:bg-white/5"
              >
                Contact us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Why us */}
      <section id="why" className="scroll-mt-24 py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            Built for teams that care about accuracy
          </h2>
          <p className="mt-4 max-w-xl text-lg text-zinc-400">
            RAG, citations, confidence gating, and human handoff so your brand stays trustworthy.
          </p>
          <ul className="mt-12 space-y-6 md:columns-2 md:gap-x-16">
            {[
              "Answers only from your knowledge base—no generic AI guesses",
              "Every reply cites the source; visitors can open the doc or page",
              "Low-confidence answers trigger “Want me to connect you to a human?”",
              "Strict mode: answer only when a source is cited, else escalate",
              "Intent-based escalation for refunds, legal, complaints, “speak to agent”",
              "Slack, email, and webhooks so you never miss an escalation",
              "Analytics: deflection rate, top unanswered questions, hours saved",
              "Domain allowlist, PII redaction, and data retention controls",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                <span className="text-zinc-300">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live chat: ask about our product */}
      <section id="chat" className="scroll-mt-24 border-t border-white/5 bg-[#0d0d12] py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            Ask anything about our product
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-zinc-400">
            Try the assistant below. It answers from our knowledge base and can connect you with a human when needed.
          </p>
          <div className="mt-10">
            {process.env.NEXT_PUBLIC_LANDING_CHAT_ORG_ID ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
                <iframe
                  title="SupportCopilot — Ask about our product"
                  src={`/widget/${process.env.NEXT_PUBLIC_LANDING_CHAT_ORG_ID}?embed=1`}
                  className="w-full h-[600px] min-h-[400px] border-0"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-12 text-center">
                <p className="text-zinc-400">
                  To show a live product chat here, create an organization, add your product docs to its knowledge base, then set{" "}
                  <code className="rounded bg-zinc-800 px-2 py-0.5 text-sm text-zinc-300">NEXT_PUBLIC_LANDING_CHAT_ORG_ID</code> to that org ID in your environment.
                </p>
                <Link
                  href="/sign-up"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white"
                >
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Contact us */}
      <section id="contact" className="scroll-mt-24 border-t border-white/5 py-24 md:py-32">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
            Contact us
          </h2>
          <p className="mt-4 text-lg text-zinc-400">
            Questions about pricing, custom plans, or enterprise? We’re here to help.
          </p>
          <div className="mt-12 flex flex-col items-center gap-8 sm:flex-row sm:justify-center">
            <a
              href="tel:+18573959451"
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-8 py-5 transition hover:border-violet-500/30 hover:bg-white/[0.04]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-400">
                <Phone className="h-6 w-6" />
              </div>
              <div className="text-left">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Phone</p>
                <p className="font-heading text-lg font-semibold text-white">+1 (857) 395-9451</p>
              </div>
            </a>
            <a
              href="mailto:sabhisheksagar200@gmail.com"
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-8 py-5 transition hover:border-violet-500/30 hover:bg-white/[0.04]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-400">
                <Mail className="h-6 w-6" />
              </div>
              <div className="text-left">
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Email</p>
                <p className="font-heading text-lg font-semibold text-white">sabhisheksagar200@gmail.com</p>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* CTA */}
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

      {/* Footer */}
      <footer className="border-t border-white/5 py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600">
              <MessageCircle className="h-4 w-4 text-white" />
            </div>
            <span className="font-heading font-semibold text-white">SupportCopilot</span>
          </div>
          <div className="flex gap-8 text-sm text-zinc-500">
            <a href="#features" className="transition hover:text-zinc-300">Features</a>
            <a href="#how-it-works" className="transition hover:text-zinc-300">How it works</a>
            <a href="#pricing" className="transition hover:text-zinc-300">Pricing</a>
            <a href="#chat" className="transition hover:text-zinc-300">Ask about product</a>
            <Link href="/dashboard" className="transition hover:text-zinc-300">Dashboard</Link>
            <a href="#contact" className="transition hover:text-zinc-300">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
