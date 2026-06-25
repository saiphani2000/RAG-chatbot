"use client";

import { useState, useRef, useEffect } from "react";
import { MessageCircle, X } from "lucide-react";

const WIDGET_URL = "https://www.supportcopilotai.com/widget/e4fcc3ce-5242-4a2a-a9f6-d68b774919a8";

export function FloatingChat() {
  const [open, setOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (!e.data?.type) return;
      if (e.data.type === "supportcopilot-close") {
        setOpen(false);
        return;
      }
      if (e.data.type !== "supportcopilot-resize" || !iframeRef.current) return;
      const h = Math.min(e.data.height ?? 500, 700);
      iframeRef.current.style.height = `${h}px`;
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return (
    <>
      {/* Floating launcher — hidden while panel is open so it doesn't overlap the chat UI */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open chat"
          className="fixed bottom-6 right-6 z-[999998] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-500/30 transition hover:scale-105 hover:shadow-violet-500/40 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 focus:ring-offset-[#0a0a0f]"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-[999999] flex w-[420px] max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d12] shadow-2xl transition">
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="text-sm font-semibold text-white">Chat with us</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <iframe
            ref={iframeRef}
            title="Virtual Assistant"
            src={`${WIDGET_URL}?embed=1`}
            className="h-[500px] w-full min-h-[400px] border-0"
          />
        </div>
      )}
    </>
  );
}
