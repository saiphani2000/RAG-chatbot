"use client";

import { useEffect, useState } from "react";
import { useOrg } from "./hooks/useOrg";
import { api } from "@/lib/api";

type Overview = {
  sources_count: number;
  conversations_count: number;
  escalations_count: number;
  escalations_open: number;
};

export default function DashboardPage() {
  const { orgId } = useOrg();
  const [data, setData] = useState<Overview | null>(null);

  useEffect(() => {
    if (!orgId) return;
    api<Overview>(`/dashboard/overview?org_id=${orgId}`).then(setData).catch(console.error);
  }, [orgId]);

  if (!orgId) return <div>Loading...</div>;
  if (!data) return <div>Loading overview...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Overview</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card title="Sources" value={data.sources_count} />
        <Card title="Conversations" value={data.conversations_count} />
        <Card title="Escalations" value={data.escalations_count} />
        <Card title="Open Escalations" value={data.escalations_open} />
      </div>
    </div>
  );
}

function Card({ title, value }: { title: string; value: number }) {
  return (
    <div className="p-6 rounded-lg bg-zinc-900 border border-zinc-800">
      <p className="text-zinc-400 text-sm mb-1">{title}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
