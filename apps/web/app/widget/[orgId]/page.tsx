"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useState, useRef, useEffect } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type Message = {
  role: "user" | "assistant";
  content: string;
  citations?: { source_title: string; url?: string; quote: string }[];
};

const QUICK_ACTIONS = [
  { label: "What can you help me with?", query: "What can you help me with?" },
  { label: "Talk to a human", escalate: true },
];

function ChatPanel({
  orgId,
  onClose,
  isOpen,
  embedMode,
  showBranding = false,
}: {
  orgId: string;
  onClose: () => void;
  isOpen: boolean;
  embedMode?: boolean;
  showBranding?: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [convId, setConvId] = useState<string | null>(null);
  const [showEscalate, setShowEscalate] = useState(false);
  const [escalateEmail, setEscalateEmail] = useState("");
  const [escalatePhone, setEscalatePhone] = useState("");
  const [escalateSubmitting, setEscalateSubmitting] = useState(false);
  const [waitingForHuman, setWaitingForHuman] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Poll for human replies when user has escalated
  useEffect(() => {
    if (!waitingForHuman || !convId || !orgId) return;
    const doPoll = async () => {
      try {
        const res = await fetch(`${API_URL}/conversations/${convId}?org_id=${orgId}`);
        if (!res.ok) return;
        const data = await res.json();
        const serverMsgs = (data.messages || []) as { role: string; content: string; citations?: { source_title: string; url?: string; quote: string }[] }[];
        setMessages((prev) => {
          // Always sync from server when it has more messages (e.g. human replied)
          if (serverMsgs.length < prev.length) return prev;
          return serverMsgs.map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
            citations: m.citations,
          }));
        });
      } catch {
        /* ignore */
      }
    };
    doPoll(); // Immediate poll
    const interval = setInterval(doPoll, 5000); // Every 5 seconds
    return () => clearInterval(interval);
  }, [waitingForHuman, convId, orgId]);

  const send = async (escalate = false, presetMessage?: string, contact?: { email?: string; phone?: string }) => {
    const text = (presetMessage || input).trim();
    if (!orgId || (!text && !escalate)) return;
    if (text) setInput("");
    setLoading(true);
    if (escalate) setEscalateSubmitting(true);
    if (text) setMessages((m) => [...m, { role: "user", content: text }]);

    try {
      const body: Record<string, unknown> = {
        org_id: orgId,
        conversation_id: convId,
        user_message: escalate ? "I need to talk to a human." : text,
        visitor_id: "widget",
        escalate,
      };
      if (escalate && contact) {
        if (contact.email?.trim()) body.visitor_email = contact.email.trim();
        if (contact.phone?.trim()) body.visitor_phone = contact.phone.trim();
      }
      const res = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Request failed");
      setConvId(data.conversation_id);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.answer, citations: data.citations },
      ]);
      if (escalate) {
        setShowEscalate(false);
        setEscalateEmail("");
        setEscalatePhone("");
        setWaitingForHuman(true);
      }
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Sorry, something went wrong. Please try again." },
      ]);
    } finally {
      setLoading(false);
      setEscalateSubmitting(false);
    }
  };

  const hasStarted = messages.length > 0;

  return (
    <>
      <div className="flex flex-col h-full min-h-0 bg-[#f0f2f5] text-[#050505] font-sans antialiased">
        {/* Header — no purple icon in panel */}
        <div className="flex items-center gap-3 px-4 py-3 bg-[#1a1a2e] text-white shrink-0">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-semibold text-[15px]">Virtual Assistant</h2>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/90 text-white">
                  BETA
                </span>
              </div>
              <p className="text-[11px] text-white/70">Support • Typically replies in seconds</p>
            </div>
          </div>
          {/* No header buttons in embed mode — parent (e.g. FloatingChat) provides its own close */}
          {!embedMode && (
            <div className="flex items-center gap-1">
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition"
                aria-label="Minimize"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition"
                aria-label="Close"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Content: one scrollable area for messages, input fixed at bottom */}
        <div className="flex-1 flex flex-col min-h-0">
          {!hasStarted ? (
            <div className="p-5 pb-2 overflow-y-auto flex-1 min-h-0">
              <h3 className="text-[22px] font-semibold text-[#050505] mb-2">How can I help you?</h3>
              <p className="text-[14px] text-[#65676b] leading-relaxed mb-4">
                I can answer questions about our products and services, explain features, and help you find what you need. I can also connect you with our support team for account or technical help.
              </p>
              <p className="text-[12px] text-[#65676b] mb-3">Select a topic or enter your question below.</p>
              <div className="space-y-2">
                {QUICK_ACTIONS.map((action, i) => (
                  <button
                    key={i}
                    onClick={() =>
                      action.escalate ? setShowEscalate(true) : send(false, action.query)
                    }
                    className="w-full text-left px-4 py-3 rounded-xl border-2 border-[#e4e6eb] bg-white text-[#0084ff] font-medium text-[14px] hover:border-[#0084ff]/50 hover:bg-[#0084ff]/5 transition"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-3 space-y-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  {m.role === "assistant" && (
                    <div className="w-8 h-8 rounded-full bg-[#e4e6eb] flex items-center justify-center text-[#65676b] text-sm shrink-0">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L14.09 8.26L21 9.27L16 14.14L17.18 21.02L12 17.77L6.82 21.02L8 14.14L3 9.27L9.91 8.26L12 2Z" />
                      </svg>
                    </div>
                  )}
                  <div className={`max-w-[78%] ${m.role === "user" ? "flex flex-col items-end" : ""}`}>
                    <div
                      className={`inline-block px-4 py-2.5 rounded-2xl shadow-sm ${
                        m.role === "user"
                          ? "rounded-tr-md bg-[#0084ff] text-white"
                          : "rounded-tl-md bg-white border border-[#e4e6eb] text-[#050505]"
                      }`}
                    >
                      <p className="text-[15px] leading-snug whitespace-pre-wrap">{m.content}</p>
                      {m.citations && m.citations.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-[#e4e6eb]/80 space-y-1.5">
                          <span className="text-[11px] font-medium text-[#65676b] uppercase tracking-wide">
                            Sources
                          </span>
                          {m.citations.map((c, j) => (
                            <div key={j} className="text-[13px]">
                              {c.quote && <p className="text-[#65676b] italic mb-0.5">&quot;{c.quote}&quot;</p>}
                              <a
                                href={c.url || "#"}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#0084ff] hover:underline font-medium"
                              >
                                {c.url ? "Open source" : c.source_title}
                              </a>
                              {!c.url && c.source_title && <span className="text-[#65676b] ml-1">— {c.source_title}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#e4e6eb] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-[#65676b]" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2L14.09 8.26L21 9.27L16 14.14L17.18 21.02L12 17.77L6.82 21.02L8 14.14L3 9.27L9.91 8.26L12 2Z" />
                    </svg>
                  </div>
                  <div className="px-4 py-3 rounded-2xl rounded-tl-md bg-white border border-[#e4e6eb] shadow-sm">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 rounded-full bg-[#65676b] animate-bounce [animation-delay:0ms]" />
                      <span className="w-2 h-2 rounded-full bg-[#65676b] animate-bounce [animation-delay:150ms]" />
                      <span className="w-2 h-2 rounded-full bg-[#65676b] animate-bounce [animation-delay:300ms]" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Input — always visible */}
          <div className="p-3 bg-white border-t border-[#e4e6eb] shrink-0 mt-auto">
            <div className="flex items-end gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(false);
                  }
                }}
                placeholder="Ask me a question..."
                className="flex-1 px-4 py-2.5 rounded-2xl bg-[#f0f2f5] border border-[#e4e6eb] text-[15px] text-[#050505] placeholder:text-[#65676b] focus:outline-none focus:ring-2 focus:ring-[#0084ff]/30 focus:border-[#0084ff]"
              />
              <button
                onClick={() => send(false)}
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-full bg-[#0084ff] text-white flex items-center justify-center disabled:opacity-40 hover:bg-[#0073e6] active:scale-95 transition shadow-sm"
                aria-label="Send"
              >
                <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            </div>
            <button
              onClick={() => setShowEscalate(true)}
              className="mt-2 text-[12px] text-[#65676b] hover:text-[#0084ff] transition flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              Talk to a human
            </button>
          </div>
          {showBranding && (
            <div className="px-3 py-2 bg-[#f0f2f5] border-t border-[#e4e6eb] shrink-0 text-center">
              <a
                href="https://www.supportcopilotai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-[#65676b] hover:text-[#0084ff] transition"
              >
                Powered by SupportCopilot
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Escalate modal with optional contact capture */}
      {showEscalate && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-4 backdrop-blur-sm z-10">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl border border-[#e4e6eb]">
            {escalateSubmitting ? (
              <div className="flex flex-col items-center justify-center py-6">
                <div className="w-12 h-12 rounded-full border-4 border-[#0084ff]/30 border-t-[#0084ff] animate-spin mb-4" />
                <p className="text-[15px] font-medium text-[#050505]">Connecting you with our team...</p>
                <p className="text-[13px] text-[#65676b] mt-1">Please wait</p>
              </div>
            ) : (
              <>
                <p className="text-[15px] text-[#050505] font-medium mb-1">Connect with our team?</p>
                <p className="text-[13px] text-[#65676b] mb-4">
                  We&apos;ll transfer this conversation to a human agent. How should we reach you? (optional but recommended)
                </p>
                <div className="space-y-3 mb-5">
              <input
                type="email"
                value={escalateEmail}
                onChange={(e) => setEscalateEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f0f2f5] border border-[#e4e6eb] text-[15px] text-[#050505] placeholder:text-[#65676b] focus:outline-none focus:ring-2 focus:ring-[#0084ff]/30 focus:border-[#0084ff]"
              />
              <input
                type="tel"
                value={escalatePhone}
                onChange={(e) => setEscalatePhone(e.target.value)}
                placeholder="Phone (optional)"
                className="w-full px-4 py-2.5 rounded-xl bg-[#f0f2f5] border border-[#e4e6eb] text-[15px] text-[#050505] placeholder:text-[#65676b] focus:outline-none focus:ring-2 focus:ring-[#0084ff]/30 focus:border-[#0084ff]"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => send(true, undefined, { email: escalateEmail, phone: escalatePhone })}
                className="flex-1 py-2.5 rounded-xl bg-[#0084ff] text-white font-medium text-[15px] hover:bg-[#0073e6] transition"
              >
                Yes, connect me
              </button>
              <button
                onClick={() => setShowEscalate(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#e4e6eb] text-[#050505] font-medium text-[15px] hover:bg-[#d8dadf] transition"
              >
                Cancel
              </button>
            </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default function WidgetPage() {
  const { orgId } = useParams();
  const searchParams = useSearchParams();
  const embedMode = searchParams.get("embed") === "1" || searchParams.get("panelOnly") === "1";
  const [panelOpen, setPanelOpen] = useState(embedMode);
  const [showBranding, setShowBranding] = useState(false);

  useEffect(() => {
    if (!orgId || typeof orgId !== "string") return;
    fetch(`${API_URL}/organizations/${orgId}/widget-config`)
      .then((res) => (res.ok ? res.json() : { show_branding: false }))
      .then((data) => setShowBranding(!!data.show_branding))
      .catch(() => setShowBranding(false));
  }, [orgId]);

  const handleClose = () => {
    if (embedMode && typeof window !== "undefined" && window.parent !== window) {
      window.parent.postMessage({ type: "supportcopilot-close" }, "*");
    }
    setPanelOpen(false);
  };

  if (!orgId) {
    return (
      <div className="min-h-[200px] flex items-center justify-center p-4 text-zinc-500 text-sm">
        Invalid widget
      </div>
    );
  }

  // Embed mode: only the chat panel, no launcher button — for embedding in your own button/container
  if (embedMode) {
    return (
      <div className="w-full h-full min-h-[400px] flex flex-col bg-white">
        <ChatPanel
          orgId={orgId as string}
          onClose={handleClose}
          isOpen={true}
          embedMode={true}
          showBranding={showBranding}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-[100vh] h-full overflow-hidden bg-transparent">
      {/* Floating launcher button — Dell-style gradient pill (bottom-right) */}
      <button
        onClick={() => setPanelOpen(true)}
        className={`fixed bottom-6 right-6 z-20 flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-white text-[15px] shadow-lg border border-white/20 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-white/40 ${
          panelOpen ? "opacity-0 pointer-events-none scale-95" : "opacity-100"
        }`}
        style={{
          background: "linear-gradient(90deg, #2563eb 0%, #4f46e5 50%, #7c3aed 100%)",
        }}
        aria-label="Open Virtual Assistant"
      >
        <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L14.09 8.26L21 9.27L16 14.14L17.18 21.02L12 17.77L6.82 21.02L8 14.14L3 9.27L9.91 8.26L12 2Z" />
        </svg>
        Virtual Assistant
      </button>

      {/* Slide-in panel from the right (extends over the page) */}
      <div
        className={`fixed inset-y-0 right-0 w-full max-w-[420px] bg-white shadow-2xl border-l border-[#e4e6eb] flex flex-col z-30 transition-transform duration-300 ease-out ${
          panelOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full min-h-0">
          <ChatPanel
            orgId={orgId as string}
            onClose={() => setPanelOpen(false)}
            isOpen={panelOpen}
            embedMode={false}
            showBranding={showBranding}
          />
        </div>
      </div>

      {/* Backdrop when panel is open — click to close */}
      <button
        onClick={() => setPanelOpen(false)}
        className={`fixed inset-0 bg-black/25 z-[25] transition-opacity duration-300 ${
          panelOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-label="Close"
      />
    </div>
  );
}
