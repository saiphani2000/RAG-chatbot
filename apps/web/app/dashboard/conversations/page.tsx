"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useOrg } from "../hooks/useOrg";
import { api } from "@/lib/api";

type Conv = { id: string; visitor_id?: string; created_at: string; updated_at: string };

export default function ConversationsPage() {
  const { orgId } = useOrg();
  const [convs, setConvs] = useState<Conv[]>([]);

  useEffect(() => {
    if (!orgId) return;
    api<Conv[]>(`/conversations?org_id=${orgId}`).then(setConvs).catch(console.error);
  }, [orgId]);

  if (!orgId) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Conversations</h1>
      <div className="space-y-2">
        {convs.map((c) => (
          <Link
            key={c.id}
            href={`/dashboard/conversations/${c.id}`}
            className="block p-4 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-violet-600 transition"
          >
            <div className="flex justify-between">
              <span className="font-mono text-sm">{c.id.slice(0, 8)}...</span>
              <span className="text-zinc-400 text-sm">{new Date(c.updated_at).toLocaleString()}</span>
            </div>
            {c.visitor_id && <span className="text-zinc-500 text-sm">Visitor: {c.visitor_id}</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
