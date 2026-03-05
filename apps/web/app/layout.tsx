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

export const metadata: Metadata = {
  title: "SupportCopilot — AI Support Chatbot That Uses Your Content",
  description: "Answer customer questions 24/7 with an AI chatbot trained on your docs, website, and FAQs. Citations, escalation to humans, and one-click embed.",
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
