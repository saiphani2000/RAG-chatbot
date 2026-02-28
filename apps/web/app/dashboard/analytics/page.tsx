"use client";

import { useEffect, useState } from "react";
import { useOrg } from "../hooks/useOrg";
import { api } from "@/lib/api";
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  ComposedChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";

type Kpis = {
  total_conversations: number;
  total_messages: number;
  user_messages: number;
  assistant_messages: number;
  unique_visitors: number;
  new_visitors: number;
  returning_visitors: number;
  escalation_count: number;
  escalation_rate_pct: number;
  deflection_rate_pct?: number;
  leads_captured?: number;
  cost_estimate_hours_saved?: number;
  escalations_open: number;
  escalations_closed: number;
  escalations_claimed: number;
  avg_messages_per_conversation: number;
  avg_first_response_time_sec: number;
  avg_time_to_close_escalation_sec: number | null;
  sources_count: number;
  documents_count: number;
  chunks_count: number;
};

type TimeSeries = { date: string; conversations: number; messages: number; escalations: number; unique_visitors: number }[];
type Hourly = { hour: number; count: number }[];
type ReasonItem = { reason: string; count: number }[];
type PriorityItem = { priority: string; count: number }[];
type SourceItem = { source_title: string; citations: number }[];
type BucketItem = { bucket: string; count: number }[];

type Analytics = {
  period_days: number;
  kpis: Kpis;
  time_series: TimeSeries;
  hourly_distribution: Hourly;
  escalation_reasons: ReasonItem;
  top_unanswered_questions?: { question: string; reason: string }[];
  escalation_priority: PriorityItem;
  top_cited_sources: SourceItem;
  messages_per_conversation_dist: BucketItem;
};

const COLORS = ["#8b5cf6", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899"];

function formatSeconds(s: number): string {
  if (s < 60) return `${Math.round(s)}s`;
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return sec ? `${m}m ${sec}s` : `${m}m`;
}

export default function AnalyticsPage() {
  const { orgId } = useOrg();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    api<Analytics>(`/analytics/overview?org_id=${orgId}&days=${days}`)
      .then(setData)
      .catch((e) => setError(e?.message || "Failed to load analytics"))
      .finally(() => setLoading(false));
  }, [orgId, days]);

  if (!orgId) return <div className="text-zinc-400">Loading...</div>;
  if (loading && !data) return <div className="text-zinc-400">Loading analytics...</div>;
  if (error) return <div className="text-amber-400">Error: {error}</div>;
  if (!data) return null;

  const { kpis, time_series, hourly_distribution, escalation_reasons, escalation_priority, top_cited_sources, top_unanswered_questions, messages_per_conversation_dist } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <div className="flex gap-2">
          {[7, 14, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition ${
                days === d ? "bg-violet-600 text-white" : "bg-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <section>
        <h2 className="text-lg font-semibold mb-4 text-zinc-300">Key Metrics</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <KpiCard label="Conversations" value={kpis.total_conversations} />
          <KpiCard label="Messages" value={kpis.total_messages} />
          <KpiCard label="Unique Visitors" value={kpis.unique_visitors} />
          <KpiCard label="New / Returning" value={`${kpis.new_visitors} / ${kpis.returning_visitors}`} />
          <KpiCard label="Escalations" value={kpis.escalation_count} sub={`${kpis.escalation_rate_pct}% rate`} />
          {kpis.deflection_rate_pct != null && <KpiCard label="Deflection rate" value={`${kpis.deflection_rate_pct}%`} sub="Resolved without human" />}
          {kpis.leads_captured != null && <KpiCard label="Leads captured" value={kpis.leads_captured} />}
          {kpis.cost_estimate_hours_saved != null && <KpiCard label="Est. hours saved" value={kpis.cost_estimate_hours_saved} sub="Based on deflected chats" />}
          <KpiCard label="Open / Closed" value={`${kpis.escalations_open} / ${kpis.escalations_closed}`} />
          <KpiCard label="Avg msgs/conv" value={kpis.avg_messages_per_conversation} decimals={1} />
          <KpiCard label="Avg first response" value={formatSeconds(kpis.avg_first_response_time_sec)} />
          <KpiCard label="Avg escalation close" value={kpis.avg_time_to_close_escalation_sec != null ? formatSeconds(kpis.avg_time_to_close_escalation_sec) : "—"} />
          <KpiCard label="Escalations claimed" value={kpis.escalations_claimed} />
          <KpiCard label="Sources" value={kpis.sources_count} />
          <KpiCard label="Documents / Chunks" value={`${kpis.documents_count} / ${kpis.chunks_count}`} />
        </div>
      </section>

      {/* Time Series */}
      <section>
        <h2 className="text-lg font-semibold mb-4 text-zinc-300">Activity Over Time</h2>
        <div className="h-72 rounded-lg bg-zinc-900 border border-zinc-800 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={time_series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
              <XAxis dataKey="date" tick={{ fill: "#a1a1aa", fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis yAxisId="left" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: 8 }} />
              <Legend />
              <Area yAxisId="left" type="monotone" dataKey="conversations" name="Conversations" fill="#8b5cf6" fillOpacity={0.3} stroke="#8b5cf6" />
              <Line yAxisId="left" type="monotone" dataKey="messages" name="Messages" stroke="#22c55e" strokeWidth={2} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="escalations" name="Escalations" stroke="#f59e0b" strokeWidth={2} dot={false} />
              <Line yAxisId="left" type="monotone" dataKey="unique_visitors" name="Unique visitors" stroke="#06b6d4" strokeWidth={2} dot={false} strokeDasharray="4 4" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Hourly Distribution */}
        <section>
          <h2 className="text-lg font-semibold mb-4 text-zinc-300">Peak Hours (Conversation Start)</h2>
          <div className="h-64 rounded-lg bg-zinc-900 border border-zinc-800 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly_distribution} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="hour" tick={{ fill: "#a1a1aa", fontSize: 11 }} tickFormatter={(h) => `${h}:00`} />
                <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: 8 }} labelFormatter={(h) => `${h}:00 - ${Number(h) + 1}:00`} />
                <Bar dataKey="count" name="Conversations" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Messages per conversation */}
        <section>
          <h2 className="text-lg font-semibold mb-4 text-zinc-300">Messages per Conversation</h2>
          <div className="h-64 rounded-lg bg-zinc-900 border border-zinc-800 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={messages_per_conversation_dist} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                <XAxis dataKey="bucket" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <YAxis tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: 8 }} />
                <Bar dataKey="count" name="Conversations" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Escalation reasons */}
        <section>
          <h2 className="text-lg font-semibold mb-4 text-zinc-300">Top Escalation Reasons</h2>
          <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-4 max-h-80 overflow-auto">
            {escalation_reasons.length === 0 ? (
              <p className="text-zinc-500 text-sm">No escalations in this period</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={escalation_reasons} layout="vertical" margin={{ top: 0, right: 60, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
                  <XAxis type="number" tick={{ fill: "#a1a1aa", fontSize: 11 }} />
                  <YAxis type="category" dataKey="reason" width={120} tick={{ fill: "#a1a1aa", fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: 8 }} />
                  <Bar dataKey="count" name="Count" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Escalation priority */}
        <section>
          <h2 className="text-lg font-semibold mb-4 text-zinc-300">Escalation Priority</h2>
          <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-4 h-72 flex items-center justify-center">
            {escalation_priority.length === 0 ? (
              <p className="text-zinc-500 text-sm">No escalations in this period</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={escalation_priority}
                    dataKey="count"
                    nameKey="priority"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {escalation_priority.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Top unanswered questions */}
      {top_unanswered_questions && top_unanswered_questions.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4 text-zinc-300">Top Unanswered Questions</h2>
          <p className="text-zinc-500 text-sm mb-4">Questions that led to escalation — consider adding these to your knowledge base.</p>
          <div className="rounded-lg bg-zinc-900 border border-zinc-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-zinc-400 border-b border-zinc-700">
                  <th className="p-3">Question</th>
                  <th className="p-3">Reason</th>
                </tr>
              </thead>
              <tbody>
                {top_unanswered_questions.map((u, i) => (
                  <tr key={i} className="border-b border-zinc-800/50">
                    <td className="p-3 max-w-md">{u.question}</td>
                    <td className="p-3 text-zinc-500">{u.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Top cited sources */}
      <section>
        <h2 className="text-lg font-semibold mb-4 text-zinc-300">Knowledge Base Usage (Top Cited Sources)</h2>
        <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-4">
          {top_cited_sources.length === 0 ? (
            <p className="text-zinc-500 text-sm">No citations in this period</p>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-zinc-400 border-b border-zinc-700">
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2">Citations</th>
                  </tr>
                </thead>
                <tbody>
                  {top_cited_sources.map((r, i) => (
                    <tr key={i} className="border-b border-zinc-800/50">
                      <td className="py-2 pr-4 truncate max-w-xs" title={r.source_title}>{r.source_title}</td>
                      <td className="py-2 text-violet-400 font-medium">{r.citations}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  decimals,
}: {
  label: string;
  value: string | number;
  sub?: string;
  decimals?: number;
}) {
  const display = typeof value === "number" && decimals != null ? value.toFixed(decimals) : String(value);
  return (
    <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
      <p className="text-zinc-400 text-xs uppercase tracking-wide mb-1">{label}</p>
      <p className="text-xl font-bold">{display}</p>
      {sub && <p className="text-zinc-500 text-xs mt-0.5">{sub}</p>}
    </div>
  );
}
