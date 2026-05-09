import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Syne, DM_Sans } from "next/font/google";
import { FloatingChatProvider } from "./components/FloatingChatProvider";
import { Analytics } from "./components/Analytics";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const SITE_URL = "https://www.supportcopilotai.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SupportCopilot — AI Support Chatbot That Uses Your Content",
    template: "%s | SupportCopilot",
  },
  description:
    "Answer customer questions 24/7 with an AI chatbot trained on your docs, website, and FAQs. Citations, human escalation, and one-click embed.",
  applicationName: "SupportCopilot",
  authors: [{ name: "SupportCopilot", url: SITE_URL }],
  generator: "Next.js",
  keywords: [
    "AI support chatbot",
    "customer support automation",
    "knowledge base chatbot",
    "live chat alternative",
    "FAQ bot",
    "support deflection",
    "RAG chatbot",
    "SupportCopilot",
  ],
  referrer: "origin-when-cross-origin",
  creator: "SupportCopilot",
  publisher: "SupportCopilot",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  openGraph: {
    type: "website",
    siteName: "SupportCopilot",
    title: "SupportCopilot — AI Support Chatbot That Uses Your Content",
    description:
      "Answer customer questions 24/7 with an AI chatbot trained on your docs, website, and FAQs. Citations, human escalation, and one-click embed.",
    url: SITE_URL,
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
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${syne.variable} ${dmSans.variable}`}>
        <body className="min-h-screen antialiased font-sans">
          {children}
          <FloatingChatProvider />
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  );
}
