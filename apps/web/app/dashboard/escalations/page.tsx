"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useOrg } from "../hooks/useOrg";
import { api } from "@/lib/api";

type Esc = {
  id: string;
  conversation_id: string;
  reason: string;
  status: string;
  conversation_summary?: string;
  user_contact?: { email?: string; phone?: string };
  claimed_by?: string | null;
  priority?: string;
  created_at: string;
  updated_at?: string;
};

function isNew(createdAt: string): boolean {
  const created = new Date(createdAt).getTime();
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  return created > dayAgo;
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function EscalationsPage() {
  const { orgId } = useOrg();
  const { user } = useUser();
  const [escs, setEscs] = useState<Esc[]>([]);
  const [filter, setFilter] = useState<"all" | "open" | "closed">("all");

  const currentUserEmail = user?.primaryEmailAddress?.emailAddress || user?.id || "";

  useEffect(() => {
    if (!orgId) return;
    const params = new URLSearchParams({ org_id: orgId });
    if (filter !== "all") params.set("status", filter);
    api<Esc[]>(`/escalations?${params}`).then(setEscs).catch(console.error);
  }, [orgId, filter]);

  const updateEsc = (escId: string, updates: Partial<Esc>) => {
    setEscs((e) => e.map((x) => (x.id === escId ? { ...x, ...updates } : x)));
  };

  const closeEsc = (escId: string) => {
    if (!orgId) return;
    api(`/escalations/${escId}?org_id=${orgId}&status=closed`, { method: "PATCH" })
      .then(() => updateEsc(escId, { status: "closed" }))
      .catch(console.error);
  };

  const claimEsc = (escId: string) => {
    if (!orgId || !currentUserEmail) return;
    api(`/escalations/${escId}?org_id=${orgId}&claimed_by=${encodeURIComponent(currentUserEmail)}`, { method: "PATCH" })
      .then(() => updateEsc(escId, { claimed_by: currentUserEmail }))
      .catch(console.error);
  };

  const unclaimEsc = (escId: string) => {
    if (!orgId) return;
    api(`/escalations/${escId}?org_id=${orgId}&claimed_by=`, { method: "PATCH" })
      .then(() => updateEsc(escId, { claimed_by: null }))
      .catch(console.error);
  };

  const setPriority = (escId: string, priority: "normal" | "urgent") => {
    if (!orgId) return;
    api(`/escalations/${escId}?org_id=${orgId}&priority=${priority}`, { method: "PATCH" })
      .then(() => updateEsc(escId, { priority }))
      .catch(console.error);
  };

  if (!orgId) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Escalations</h1>
      <div className="flex gap-4 mb-6">
        {(["all", "open", "closed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded ${filter === f ? "bg-violet-600" : "bg-zinc-800"}`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {escs.map((e) => (
          <div key={e.id} className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Link href={`/dashboard/conversations/${e.conversation_id}`} className="text-violet-400 hover:underline">
                    View conversation
                  </Link>
                  {isNew(e.created_at) && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/80 text-white uppercase">
                      New
                    </span>
                  )}
                  {e.priority === "urgent" && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-900/50 text-red-400 uppercase">Urgent</span>
                  )}
                </div>
                <p className="text-zinc-500 text-sm mt-1">{formatTimestamp(e.created_at)}</p>
                <p className="text-zinc-400 mt-1">{e.reason}</p>
                {e.claimed_by && (
                  <p className="text-zinc-400 text-sm mt-1">Claimed by: {e.claimed_by}</p>
                )}
                {e.user_contact && (e.user_contact.email || e.user_contact.phone) && (
                  <p className="text-zinc-400 text-sm mt-1">
                    {e.user_contact.email && <span>Email: {e.user_contact.email}</span>}
                    {e.user_contact.email && e.user_contact.phone && " · "}
                    {e.user_contact.phone && <span>Phone: {e.user_contact.phone}</span>}
                  </p>
                )}
                {e.conversation_summary && <p className="text-zinc-500 text-sm mt-2">{e.conversation_summary.slice(0, 150)}...</p>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className={`px-2 py-1 rounded text-sm ${e.status === "open" ? "bg-yellow-900/50 text-yellow-400" : "bg-zinc-700 text-zinc-400"}`}>
                  {e.status}
                </span>
                    {e.status === "open" && (
                      <>
                        {e.claimed_by ? (
                          e.claimed_by === currentUserEmail ? (
                            <button onClick={() => unclaimEsc(e.id)} className="px-2 py-1 rounded bg-zinc-700 text-sm">Unclaim</button>
                          ) : null
                        ) : currentUserEmail ? (
                          <button onClick={() => claimEsc(e.id)} className="px-2 py-1 rounded bg-violet-600 text-sm">Claim</button>
                        ) : null}
                        {e.priority === "urgent" ? (
                          <button onClick={() => setPriority(e.id, "normal")} className="px-2 py-1 rounded bg-zinc-700 text-sm">Normal</button>
                        ) : (
                          <button onClick={() => setPriority(e.id, "urgent")} className="px-2 py-1 rounded bg-red-900/50 text-red-300 text-sm">Urgent</button>
                        )}
                        <button onClick={() => closeEsc(e.id)} className="px-2 py-1 rounded bg-zinc-700 text-sm">Close</button>
                      </>
                    )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
