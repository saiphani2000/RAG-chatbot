"use client";

import { usePathname } from "next/navigation";
import { FloatingChat } from "./FloatingChat";

export function FloatingChatProvider() {
  const pathname = usePathname();

  // Don't show the floating button inside the embeddable widget pages
  if (pathname?.startsWith("/widget")) return null;

  return <FloatingChat />;
}
