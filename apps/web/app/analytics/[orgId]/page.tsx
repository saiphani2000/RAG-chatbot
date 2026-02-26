"use client";

/**
 * Customer-facing analytics summary.
 * Embeddable via iframe: /analytics/{orgId}?days=7
 * Or link from dashboard for org owners to share/view their stats.
 */

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";

type Summary = {
  period_days: number;
  conversations: number;
  messages: number;
  unique_visitors: number;
  escalations: number;
  escalation_rate_pct: number;
  avg_messages_per_conversation: number;
};

export default function CustomerAnalyticsPage() {
  const params = useParams();
  const orgId = params.orgId as string;
  const [days, setDays] = useState(7);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) return;
    api<Summary>(`/analytics/summary?org_id=${orgId}&days=${days}`)
      .then(setData)
      .catch((e) => setError(e?.message || "Failed to load"))
      .finally(() => {});
  }, [orgId, days]);

  if (!orgId) return null;
  if (error) return <div className="p-6 text-amber-400">Error: {error}</div>;
  if (!data) return <div className="p-6 text-zinc-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl font-bold mb-2">Support Analytics</h1>
        <p className="text-zinc-400 text-sm mb-6">
          Last {data.period_days} days
        </p>

        <div className="flex gap-2 mb-6">
          {[7, 14, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded text-sm ${
                days === d ? "bg-violet-600" : "bg-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {d} days
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard label="Conversations" value={data.conversations} />
          <StatCard label="Messages" value={data.messages} />
          <StatCard label="Unique visitors" value={data.unique_visitors} />
          <StatCard label="Escalations" value={data.escalations} sub={`${data.escalation_rate_pct}% rate`} />
          <StatCard label="Avg msgs/conv" value={data.avg_messages_per_conversation} decimals={1} />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  decimals,
}: {
  label: string;
  value: number;
  sub?: string;
  decimals?: number;
}) {
  const display = decimals != null ? value.toFixed(decimals) : String(value);
  return (
    <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
      <p className="text-zinc-400 text-xs uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-bold">{display}</p>
      {sub && <p className="text-zinc-500 text-xs mt-0.5">{sub}</p>}
    </div>
  );
}
