"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useOrg } from "../../hooks/useOrg";
import { api } from "@/lib/api";

type Message = { id: string; role: string; content: string; citations?: { chunk_id: string; source_title: string; url?: string; quote: string }[]; created_at: string };

export default function ConversationPage() {
  const { id } = useParams();
  const router = useRouter();
  const { orgId } = useOrg();
  const [conv, setConv] = useState<{ id: string; messages: Message[] } | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const fetchConv = useCallback(() => {
    if (!orgId || !id) return;
    api<{ id: string; messages: Message[] }>(`/conversations/${id}?org_id=${orgId}`)
      .then(setConv)
      .catch(() => router.push("/dashboard/conversations"));
  }, [orgId, id, router]);

  useEffect(() => {
    fetchConv();
  }, [fetchConv]);

  const sendReply = async () => {
    if (!orgId || !id || !replyText.trim()) return;
    setSending(true);
    try {
      await api(`/conversations/${id}/messages?org_id=${orgId}`, {
        method: "POST",
        body: JSON.stringify({ content: replyText.trim() }),
      });
      setReplyText("");
      fetchConv();
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  if (!orgId || !conv) return <div>Loading...</div>;

  return (
    <div>
      <button onClick={() => router.back()} className="mb-4 text-zinc-400 hover:text-white">
        ← Back
      </button>
      <h1 className="text-2xl font-bold mb-6">Conversation</h1>
      <div className="space-y-4">
        {conv.messages.map((m) => (
          <div key={m.id} className={`p-4 rounded-lg ${m.role === "user" ? "bg-zinc-800 ml-8" : "bg-zinc-900 border border-zinc-800 mr-8"}`}>
            <p className="text-sm text-zinc-400 mb-2">{m.role}</p>
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.citations && m.citations.length > 0 && (
              <div className="mt-4 pt-4 border-t border-zinc-700">
                <p className="text-sm text-zinc-400 mb-2">Citations:</p>
                {m.citations.map((c, i) => (
                  <div key={i} className="text-sm text-zinc-300">
                    {c.url ? (
                      <a href={c.url} target="_blank" rel="noreferrer" className="text-violet-400 hover:underline">
                        {c.source_title}
                      </a>
                    ) : (
                      <span className="text-violet-400">{c.source_title}</span>
                    )}
                    {c.url && <span className="text-zinc-500 ml-2">({c.url})</span>}
                    {c.quote && <p className="text-zinc-500 mt-1 italic">&quot;{c.quote}&quot;</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 p-4 rounded-lg bg-zinc-900 border border-zinc-800">
        <h2 className="text-lg font-semibold mb-3">Reply to visitor</h2>
        <p className="text-sm text-zinc-400 mb-3">
          Your reply will appear in the chat. The visitor will see it within about 20 seconds, or sooner if they send a new message.
        </p>
        <div className="flex gap-2">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Type your message..."
            rows={3}
            className="flex-1 px-4 py-3 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-none"
          />
          <button
            onClick={sendReply}
            disabled={sending || !replyText.trim()}
            className="px-4 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium shrink-0"
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
