import type { Metadata } from "next";
import Link from "next/link";
import {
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
  MessageCircle,
} from "lucide-react";
import { LandingNav } from "./components/LandingNav";
import { HeroCTA } from "./components/HeroCTA";
import { LandingBottomCTA } from "./components/LandingBottomCTA";

const SITE_URL = "https://www.supportcopilotai.com";

export const metadata: Metadata = {
  title: "SupportCopilot — AI Support Chatbot That Uses Your Content",
  description:
    "Answer customer questions 24/7 with an AI chatbot trained on your docs, website, and FAQs. Citations, human escalation, and one-click embed. Start free for 14 days.",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "SupportCopilot",
    title: "SupportCopilot — AI Support Chatbot That Uses Your Content",
    description:
      "Answer customer questions 24/7 with an AI chatbot trained on your docs, website, and FAQs. Citations, human escalation, and one-click embed. Start free for 14 days.",
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "SupportCopilot — AI customer support chatbot",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SupportCopilot — AI Support Chatbot That Uses Your Content",
    description:
      "Answer customer questions 24/7 with an AI chatbot trained on your docs, website, and FAQs. Citations, human escalation, and one-click embed.",
    images: [`${SITE_URL}/og-image.png`],
  },
  keywords: [
    "AI support chatbot",
    "customer support automation",
    "knowledge base chatbot",
    "RAG chatbot",
    "AI customer service",
    "support widget",
    "FAQ bot",
    "live chat alternative",
    "support deflection",
    "SupportCopilot",
  ],
  robots: { index: true, follow: true },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "SupportCopilot",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo.png`,
      },
      contactPoint: [
        {
          "@type": "ContactPoint",
          telephone: "+1-203-224-0522",
          contactType: "customer support",
          email: "supportcopilotai@gmail.com",
        },
      ],
      sameAs: [],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "SupportCopilot",
      description:
        "AI-powered customer support chatbot that answers from your own content—docs, website, and FAQs—with citations and human handoff.",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#product`,
      name: "SupportCopilot",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Embeddable AI support chatbot trained on your knowledge base. Answers with citations, escalates to humans, and embeds on any site with one line of code.",
      offers: [
        {
          "@type": "Offer",
          name: "Starter",
          price: "19.00",
          priceCurrency: "USD",
          description: "Up to 3 knowledge sources, 500 conversations/month",
        },
        {
          "@type": "Offer",
          name: "Pro",
          price: "50.00",
          priceCurrency: "USD",
          description:
            "Up to 20 knowledge sources, 5,000 conversations/month, analytics",
        },
        {
          "@type": "Offer",
          name: "Business",
          description: "Custom pricing for high-volume teams",
        },
      ],
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen bg-[#0a0a0f] text-zinc-100">
        <LandingNav />

        {/* Hero */}
        <section className="relative overflow-hidden pt-28 pb-24 md:pt-36 md:pb-32">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(139,92,246,0.25),transparent)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_80%_50%,rgba(217,70,239,0.12),transparent)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_20%_80%,rgba(59,130,246,0.1),transparent)]" />
          <div className="relative mx-auto max-w-5xl px-6 text-center">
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
              Put an AI assistant on your site in minutes. It answers from your
              docs, website, and FAQs—cites every source—and hands off to a
              human when needed. One embed. Full control.
            </p>
            <HeroCTA />
          </div>
        </section>

        {/* Social proof / one-liner */}
        <section className="border-y border-white/5 bg-white/[0.02] py-8">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <p className="font-heading text-lg font-semibold text-zinc-300 md:text-xl">
              Your content. Your answers. Citations for every reply. Human
              handoff in one click.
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
              Train the AI on your knowledge base. Embed the widget. Escalate
              when it can&apos;t help. Reply from your dashboard.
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
                  desc: '"Talk to a human" triggers Slack and email alerts. You reply in the same thread; the visitor sees it live.',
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
                  <h3 className="mt-5 font-heading text-xl font-semibold text-white">
                    {f.title}
                  </h3>
                  <p className="mt-3 text-zinc-400">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-24 border-t border-white/5 bg-[#0d0d12] py-24 md:py-32"
        >
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
              How it works
            </h2>
            <p className="mt-4 max-w-xl text-lg text-zinc-400">
              Three steps from signup to a live assistant on your site.
            </p>
            <div className="mt-16 grid gap-12 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Add your content",
                  detail:
                    "Upload docs, add a website URL to crawl, or create FAQ items. We chunk and index everything for fast retrieval.",
                },
                {
                  step: "02",
                  title: "Embed the widget",
                  detail:
                    "Copy one snippet from Settings and paste it before </body> on your site. The chat appears as a floating button or inline panel.",
                },
                {
                  step: "03",
                  title: "Handle escalations",
                  detail:
                    "When someone asks for a human, you get Slack/email and can reply directly in the conversation from your dashboard.",
                },
              ].map((s) => (
                <div key={s.step} className="relative">
                  <span className="font-heading text-6xl font-bold text-white/5">
                    {s.step}
                  </span>
                  <h3 className="mt-2 font-heading text-xl font-semibold text-white">
                    {s.title}
                  </h3>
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
        <section
          id="pricing"
          className="scroll-mt-24 border-t border-white/5 bg-[#0d0d12] py-24 md:py-32"
        >
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
              Simple pricing that scales with you
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-zinc-400">
              Start free for 14 days, then pick the plan that fits. No hidden
              fees.
            </p>

            {/* Trust lines */}
            <div className="mt-8 flex flex-wrap gap-4">
              {[
                "Answers come from your content — with citations.",
                "If unsure → handoff to a human. No guessing.",
                "Cancel anytime. No lock-in.",
              ].map((t) => (
                <div
                  key={t}
                  className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-4 py-1.5 text-sm text-emerald-400"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  {t}
                </div>
              ))}
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {/* Starter */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8">
                <h3 className="font-heading text-xl font-semibold text-white">
                  Starter
                </h3>
                <p className="mt-2 text-zinc-400">
                  Perfect for small sites. Try free, then a flat monthly rate.
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-heading text-4xl font-bold text-white">
                    $19
                  </span>
                  <span className="text-zinc-500">/month</span>
                </div>
                <p className="mt-1.5 text-sm text-violet-400">
                  14-day free trial · card required
                </p>
                <ul className="mt-8 space-y-3 text-sm text-zinc-300">
                  {[
                    "1 organization",
                    "Up to 3 knowledge sources",
                    "500 conversations / month",
                    "Widget + citations + escalation",
                    "Slack & email notifications",
                    '"Powered by SupportCopilot" badge',
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/sign-up"
                  className="mt-8 block w-full rounded-xl border border-zinc-600 py-3 text-center text-sm font-medium text-white transition hover:border-violet-500 hover:bg-white/5"
                >
                  Start free trial
                </Link>
              </div>

              {/* Pro — highlighted */}
              <div className="relative rounded-2xl border-2 border-violet-500/50 bg-gradient-to-b from-violet-500/10 to-transparent p-8 shadow-lg shadow-violet-500/10">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-violet-600 px-3 py-0.5 text-xs font-semibold text-white">
                  Most popular
                </div>
                <h3 className="font-heading text-xl font-semibold text-white">
                  Pro
                </h3>
                <p className="mt-2 text-zinc-400">
                  For growing teams that need more volume, analytics, and
                  integrations.
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-heading text-4xl font-bold text-white">
                    $50
                  </span>
                  <span className="text-zinc-500">/month</span>
                </div>
                <p className="mt-1.5 text-sm text-emerald-400">
                  14-day free trial · no card required · $500/yr (save 2 months)
                </p>
                <ul className="mt-8 space-y-3 text-sm text-zinc-300">
                  {[
                    "Everything in Starter",
                    "Up to 20 knowledge sources",
                    "5,000 conversations / month",
                    "Full analytics & deflection metrics",
                    "Webhooks (Zapier, Zendesk)",
                    "Domain allowlist & data retention",
                    'No "Powered by" branding',
                    "Priority email support",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                      {f}
                    </li>
                  ))}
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
                <h3 className="font-heading text-xl font-semibold text-white">
                  Business
                </h3>
                <p className="mt-2 text-zinc-400">
                  High-volume teams and agencies. Custom limits and dedicated
                  support.
                </p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-heading text-4xl font-bold text-white">
                    Custom
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-zinc-500">
                  Usage-based pricing available
                </p>
                <ul className="mt-8 space-y-3 text-sm text-zinc-300">
                  {[
                    "Everything in Pro",
                    "Multiple organizations",
                    "High conversation limits (custom)",
                    "SSO & advanced security",
                    "SLA & dedicated support",
                    "Custom integrations",
                  ].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                      {f}
                    </li>
                  ))}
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
              RAG, citations, confidence gating, and human handoff so your brand
              stays trustworthy.
            </p>
            <ul className="mt-12 space-y-6 md:columns-2 md:gap-x-16">
              {[
                "Answers only from your knowledge base—no generic AI guesses",
                "Every reply cites the source; visitors can open the doc or page",
                'Low-confidence answers trigger "Want me to connect you to a human?"',
                "Strict mode: answer only when a source is cited, else escalate",
                'Intent-based escalation for refunds, legal, complaints, "speak to agent"',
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
        <section
          id="chat"
          className="scroll-mt-24 border-t border-white/5 bg-[#0d0d12] py-24 md:py-32"
        >
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
              Ask anything about our product
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-zinc-400">
              Try the assistant below. It answers from our knowledge base and
              can connect you with a human when needed.
            </p>
            <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
              <iframe
                id="supportcopilot-widget"
                src="https://www.supportcopilotai.com/widget/e4fcc3ce-5242-4a2a-a9f6-d68b774919a8?embed=1"
                title="SupportCopilot Virtual Assistant Demo"
                className="h-[600px] min-h-[400px] w-full border-0"
              />
            </div>
          </div>
        </section>

        {/* Contact us */}
        <section
          id="contact"
          className="scroll-mt-24 border-t border-white/5 py-24 md:py-32"
        >
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-white md:text-4xl">
              Contact us
            </h2>
            <p className="mt-4 text-lg text-zinc-400">
              Questions about pricing, custom plans, or enterprise? We&apos;re
              here to help.
            </p>
            <div className="mt-12 flex flex-col items-center gap-8 sm:flex-row sm:justify-center">
              <a
                href="tel:+12032240522"
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-8 py-5 transition hover:border-violet-500/30 hover:bg-white/[0.04]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-400">
                  <Phone className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                    Phone
                  </p>
                  <p className="font-heading text-lg font-semibold text-white">
                    +1 (203) 224-0522
                  </p>
                </div>
              </a>
              <a
                href="mailto:supportcopilotai@gmail.com"
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-8 py-5 transition hover:border-violet-500/30 hover:bg-white/[0.04]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-400">
                  <Mail className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                    Email
                  </p>
                  <p className="font-heading text-lg font-semibold text-white">
                    supportcopilotai@gmail.com
                  </p>
                </div>
              </a>
            </div>
          </div>
        </section>

        <LandingBottomCTA />

        {/* Footer */}
        <footer className="border-t border-white/5 py-12">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 md:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600">
                <MessageCircle className="h-4 w-4 text-white" />
              </div>
              <span className="font-heading font-semibold text-white">
                SupportCopilot
              </span>
            </div>
            <div className="flex gap-8 text-sm text-zinc-500">
              <a href="#features" className="transition hover:text-zinc-300">
                Features
              </a>
              <a href="#how-it-works" className="transition hover:text-zinc-300">
                How it works
              </a>
              <a href="#pricing" className="transition hover:text-zinc-300">
                Pricing
              </a>
              <a href="#chat" className="transition hover:text-zinc-300">
                Ask about product
              </a>
              <Link href="/dashboard" className="transition hover:text-zinc-300">
                Dashboard
              </Link>
              <a href="#contact" className="transition hover:text-zinc-300">
                Contact
              </a>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
