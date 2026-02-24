"use client";

import { useEffect, useState } from "react";
import { useOrg } from "../hooks/useOrg";
import { api } from "@/lib/api";

type Dataset = { id: string; name: string; items_count: number };

export default function EvalsPage() {
  const { orgId } = useOrg();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [items, setItems] = useState<{ question: string; expected_keywords: string }[]>([{ question: "", expected_keywords: "" }]);

  const load = () => {
    if (!orgId) return;
    api<Dataset[]>(`/evals/datasets?org_id=${orgId}`).then(setDatasets).catch(console.error);
  };

  useEffect(() => load(), [orgId]);

  const createDataset = () => {
    if (!orgId) return;
    const parsed = items
      .filter((i) => i.question.trim())
      .map((i) => ({
        question: i.question.trim(),
        expected_keywords: i.expected_keywords.split(",").map((s) => s.trim()).filter(Boolean),
      }));
    if (!parsed.length) return;
    api("/evals/datasets", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, name: name || "Eval Dataset", items: parsed }),
    }).then(() => {
      setShowCreate(false);
      setName("");
      setItems([{ question: "", expected_keywords: "" }]);
      load();
    }).catch(console.error);
  };

  const runEvals = (datasetId: string) => {
    if (!orgId) return;
    api<{ run_id: string }>("/evals/run", {
      method: "POST",
      body: JSON.stringify({ org_id: orgId, dataset_id: datasetId }),
    }).then((r) => window.location.href = `/dashboard/evals/${r.run_id}`).catch(console.error);
  };

  if (!orgId) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Evals</h1>
      <button onClick={() => setShowCreate(true)} className="px-4 py-2 rounded bg-violet-600 mb-6">
        Create dataset
      </button>
      {showCreate && (
        <div className="p-6 rounded-lg bg-zinc-900 border border-zinc-800 mb-6">
          <input
            placeholder="Dataset name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2 rounded bg-zinc-800 border border-zinc-700 mb-4"
          />
          {items.map((item, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input
                placeholder="Question"
                value={item.question}
                onChange={(e) => {
                  const n = [...items];
                  n[i].question = e.target.value;
                  setItems(n);
                }}
                className="flex-1 px-4 py-2 rounded bg-zinc-800 border border-zinc-700"
              />
              <input
                placeholder="Expected keywords (comma-separated)"
                value={item.expected_keywords}
                onChange={(e) => {
                  const n = [...items];
                  n[i].expected_keywords = e.target.value;
                  setItems(n);
                }}
                className="flex-1 px-4 py-2 rounded bg-zinc-800 border border-zinc-700"
              />
            </div>
          ))}
          <div className="flex gap-2 mt-4">
            <button onClick={() => setItems([...items, { question: "", expected_keywords: "" }])} className="px-4 py-2 rounded bg-zinc-700">+ Row</button>
            <button onClick={createDataset} className="px-4 py-2 rounded bg-violet-600">Create</button>
            <button onClick={() => setShowCreate(false)} className="px-4 py-2 rounded bg-zinc-700">Cancel</button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {datasets.map((d) => (
          <div key={d.id} className="p-4 rounded-lg bg-zinc-900 border border-zinc-800 flex justify-between items-center">
            <span>{d.name} ({d.items_count} items)</span>
            <button onClick={() => runEvals(d.id)} className="px-4 py-2 rounded bg-violet-600">Run</button>
          </div>
        ))}
      </div>
    </div>
  );
}
