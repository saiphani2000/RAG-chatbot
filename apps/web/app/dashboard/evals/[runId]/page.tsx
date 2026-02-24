"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useOrg } from "../../hooks/useOrg";
import { api } from "@/lib/api";

type Result = { question: string; answer?: string; groundedness_score: number; keyword_score: number };

export default function EvalRunPage() {
  const { runId } = useParams();
  const router = useRouter();
  const { orgId } = useOrg();
  const [data, setData] = useState<{ id: string; status: string; results: Result[] } | null>(null);

  useEffect(() => {
    if (!orgId || !runId) return;
    api<{ id: string; status: string; results: Result[] }>(`/evals/runs/${runId}?org_id=${orgId}`)
      .then(setData)
      .catch(() => router.push("/dashboard/evals"));
  }, [orgId, runId, router]);

  if (!orgId || !data) return <div>Loading...</div>;

  const avgG = data.results.length ? data.results.reduce((s, r) => s + r.groundedness_score, 0) / data.results.length : 0;
  const avgK = data.results.length ? data.results.reduce((s, r) => s + r.keyword_score, 0) / data.results.length : 0;

  return (
    <div>
      <button onClick={() => router.back()} className="mb-4 text-zinc-400 hover:text-white">← Back</button>
      <h1 className="text-2xl font-bold mb-6">Eval Run</h1>
      <div className="flex gap-4 mb-6">
        <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
          <p className="text-zinc-400 text-sm">Avg Groundedness</p>
          <p className="text-xl font-bold">{(avgG * 100).toFixed(1)}%</p>
        </div>
        <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
          <p className="text-zinc-400 text-sm">Avg Keyword Score</p>
          <p className="text-xl font-bold">{(avgK * 100).toFixed(1)}%</p>
        </div>
      </div>
      <div className="space-y-4">
        {data.results.map((r, i) => (
          <div key={i} className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
            <p className="font-medium">{r.question}</p>
            <p className="text-zinc-400 mt-2">{r.answer}</p>
            <div className="flex gap-4 mt-2 text-sm">
              <span>Groundedness: {(r.groundedness_score * 100).toFixed(0)}%</span>
              <span>Keywords: {(r.keyword_score * 100).toFixed(0)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
