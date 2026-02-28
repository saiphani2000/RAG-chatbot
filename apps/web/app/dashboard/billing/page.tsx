"use client";

import { useState, useEffect } from "react";
import { useOrg } from "../hooks/useOrg";
import { useUser } from "@clerk/nextjs";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function BillingPage() {
  const { orgId } = useOrg();
  const { user } = useUser();
  const [plan, setPlan] = useState<string>("starter");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) return;
    api<{ id: string; name: string; plan: string }>(`/organizations/${orgId}`)
      .then((r) => setPlan(r.plan || "starter"))
      .catch(() => setPlan("starter"));
  }, [orgId]);

  const openPortal = () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    const returnUrl = typeof window !== "undefined" ? `${window.location.origin}/dashboard/billing` : "";
    fetch(`${API_URL}/billing/create-portal-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ org_id: orgId, return_url: returnUrl }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.url) window.location.href = data.url;
        else setError(data.detail || "Could not open billing portal");
      })
      .catch((e) => setError(e?.message || "Failed to open billing portal"))
      .finally(() => setLoading(false));
  };

  const upgradeToStarter = () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const customerEmail = user?.primaryEmailAddress?.emailAddress || undefined;
    fetch(`${API_URL}/billing/create-checkout-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        org_id: orgId,
        plan: "starter",
        success_url: `${origin}/dashboard/billing?success=1`,
        cancel_url: `${origin}/dashboard/billing`,
        customer_email: customerEmail,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.url) window.location.href = data.url;
        else setError(data.detail || "Could not start checkout");
      })
      .catch((e) => setError(e?.message || "Failed to start checkout"))
      .finally(() => setLoading(false));
  };

  const upgradeToPro = (annual: boolean) => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const customerEmail = user?.primaryEmailAddress?.emailAddress || undefined;
    fetch(`${API_URL}/billing/create-checkout-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        org_id: orgId,
        plan: annual ? "pro_annual" : "pro_monthly",
        success_url: `${origin}/dashboard/billing?success=1`,
        cancel_url: `${origin}/dashboard/billing`,
        customer_email: customerEmail,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.url) window.location.href = data.url;
        else setError(data.detail || "Could not start checkout");
      })
      .catch((e) => setError(e?.message || "Failed to start checkout"))
      .finally(() => setLoading(false));
  };

  if (!orgId) return <div className="text-zinc-400">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Billing</h1>
      <div className="max-w-xl space-y-6">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <p className="text-sm text-zinc-500 uppercase tracking-wider">Current plan</p>
          <p className="mt-2 text-xl font-semibold text-white capitalize">{plan}</p>
          <p className="mt-2 text-zinc-400 text-sm">
            {plan === "starter" && "Up to 3 sources, 500 conversations/month. Upgrade for unlimited usage and full analytics."}
            {plan === "pro" && "Unlimited sources and conversations, full analytics, webhooks, domain allowlist."}
            {plan === "business" && "Custom limits and dedicated support."}
          </p>
        </div>
        {error && (
          <div className="p-4 rounded-lg bg-red-950/50 border border-red-800 text-red-200 text-sm">
            {error}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={openPortal}
            disabled={loading}
            className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 py-2.5 text-sm font-medium text-white"
          >
            {loading ? "Opening…" : "Manage billing & subscription"}
          </button>
          {plan === "starter" && (
            <>
              <button
                type="button"
                onClick={upgradeToStarter}
                disabled={loading}
                className="rounded-xl border border-zinc-500 text-zinc-400 hover:bg-zinc-500/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium"
              >
                Subscribe to Starter ($2/mo)
              </button>
              <button
                type="button"
                onClick={() => upgradeToPro(false)}
                disabled={loading}
                className="rounded-xl border border-violet-500 text-violet-400 hover:bg-violet-500/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium"
              >
                Upgrade to Pro ($50/mo)
              </button>
              <button
                type="button"
                onClick={() => upgradeToPro(true)}
                disabled={loading}
                className="rounded-xl border border-emerald-500 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium"
              >
                Pro annually ($500/yr)
              </button>
            </>
          )}
        </div>
        <p className="text-zinc-500 text-sm">
          Manage payment method, invoices, and cancel or change plan in the billing portal. Upgrading starts a 14-day free trial.
        </p>
      </div>
    </div>
  );
}
