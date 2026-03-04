"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useOrg } from "../hooks/useOrg";
import { useUser } from "@clerk/nextjs";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function BillingPage() {
  const { orgId, plan: orgPlan, refetch: refetchOrg } = useOrg();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const [plan, setPlan] = useState<string>("none");
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) return;
    api<{ id: string; name: string; plan: string; trial_ends_at?: string }>(`/organizations/${orgId}`)
      .then((r) => {
        setPlan(r.plan || "none");
        setTrialEndsAt(r.trial_ends_at || null);
      })
      .catch(() => setPlan("none"));
  }, [orgId]);

  // Sync plan from useOrg hook whenever it updates (layout-level refetch propagates here)
  useEffect(() => {
    if (orgPlan && orgPlan !== "none") {
      setPlan(orgPlan);
    }
  }, [orgPlan]);

  // After Stripe checkout success: show plan optimistically from URL param, then poll DB
  // until webhook has updated the plan (webhooks can take 5–30s).
  useEffect(() => {
    if (searchParams.get("success") !== "1" || !orgId) return;

    // Optimistic update: Stripe redirects with ?success=1&plan=starter|pro so we can
    // show the correct plan immediately without waiting for the webhook.
    const pendingPlan = searchParams.get("plan");
    if (pendingPlan && pendingPlan !== "none") {
      setPlan(pendingPlan);
      refetchOrg?.();
    }

    const poll = () => {
      refetchOrg?.();
      api<{ id: string; name: string; plan: string; trial_ends_at?: string }>(`/organizations/${orgId}`)
        .then((r) => {
          const p = r.plan || "none";
          if (p !== "none") {
            setPlan(p);
            setTrialEndsAt(r.trial_ends_at || null);
          }
        })
        .catch(() => {});
    };

    // Poll at increasing intervals to catch webhook updates
    const timers = [
      setTimeout(poll, 2000),
      setTimeout(poll, 5000),
      setTimeout(poll, 10000),
      setTimeout(poll, 20000),
      setTimeout(poll, 30000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [searchParams, orgId, refetchOrg]);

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
        success_url: `${origin}/dashboard/billing?success=1&plan=starter`,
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

  const startProTrial = () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    fetch(`${API_URL}/billing/start-pro-trial`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ org_id: orgId }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.plan === "pro") {
          setPlan("pro");
          setTrialEndsAt(data.trial_ends_at || null);
          refetchOrg?.(); // Update layout so "Subscribe" banner disappears
        } else {
          setError(data.detail || "Could not start trial");
        }
      })
      .catch((e) => setError(e?.message || "Failed to start Pro trial"))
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
        success_url: `${origin}/dashboard/billing?success=1&plan=pro`,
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

  const activePlan = (plan === "none" && orgPlan && orgPlan !== "none") ? orgPlan : plan;

  if (!orgId) return <div className="text-zinc-400">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Billing</h1>
      <div className="max-w-xl space-y-6">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <p className="text-sm text-zinc-500 uppercase tracking-wider">Current plan</p>
          <p className="mt-2 text-xl font-semibold text-white capitalize">{activePlan}</p>
          <p className="mt-2 text-zinc-400 text-sm">
            {activePlan === "none" && "Subscribe to get started. Option 1: Starter — 14-day free trial, then $19/month (card required). Option 2: Pro — 14-day free trial, no card needed."}
            {activePlan === "starter" && "Up to 3 sources, 500 conversations/month. Upgrade to Pro for more sources, 5,000 conversations/month, full analytics, and no branding."}
            {activePlan === "pro" && (trialEndsAt
              ? "Your Pro trial ends soon. Subscribe to keep Pro access."
              : "Up to 20 sources, 5,000 conversations/month, full analytics, webhooks, domain allowlist, no branding.")}
            {activePlan === "business" && "Custom limits and dedicated support."}
          </p>
        </div>
        {error && (
          <div className="p-4 rounded-lg bg-red-950/50 border border-red-800 text-red-200 text-sm">
            {error}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          {activePlan === "none" && (
            <>
              <button
                type="button"
                onClick={upgradeToStarter}
                disabled={loading}
                className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-6 py-3 text-sm font-medium text-white"
              >
                {loading ? "Opening…" : "Subscribe to Starter — 14-day free trial, then $19/month (card required)"}
              </button>
              <button
                type="button"
                onClick={startProTrial}
                disabled={loading}
                className="rounded-xl border border-emerald-500 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50 px-6 py-3 text-sm font-medium"
              >
                {loading ? "Starting…" : "Start Pro trial — 14 days, no card"}
              </button>
            </>
          )}
          {activePlan !== "none" && (
            <button
              type="button"
              onClick={openPortal}
              disabled={loading}
              className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 py-2.5 text-sm font-medium text-white"
            >
              {loading ? "Opening…" : "Manage billing & subscription"}
            </button>
          )}
          {activePlan === "pro" && trialEndsAt && (
            <>
              <p className="text-sm text-amber-400 w-full">
                Trial ends {new Date(trialEndsAt).toLocaleDateString()}. Subscribe to keep Pro.
              </p>
              <button
                type="button"
                onClick={() => upgradeToPro(false)}
                disabled={loading}
                className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 py-2.5 text-sm font-medium text-white"
              >
                Subscribe to Pro — $50/mo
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
          {activePlan === "starter" && (
            <>
              <button
                type="button"
                onClick={() => upgradeToPro(false)}
                disabled={loading}
                className="rounded-xl border border-violet-500 text-violet-400 hover:bg-violet-500/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium"
              >
                Upgrade to Pro — $50/mo (5,000 conversations, 20 sources)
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
          {activePlan === "none"
            ? "Starter: 14-day free trial, then $19/month (card required). Pro: 14-day free trial, no card — subscribe before it ends to keep Pro."
            : activePlan === "pro" && trialEndsAt
              ? "Your Pro trial is active. Subscribe before it ends to continue using Pro features."
              : "Manage payment method, invoices, and cancel or change plan in the billing portal."}
        </p>
      </div>
    </div>
  );
}
