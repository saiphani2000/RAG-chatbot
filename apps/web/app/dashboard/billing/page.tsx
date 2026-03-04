"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useOrg } from "../hooks/useOrg";
import { useUser } from "@clerk/nextjs";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface SubStatus {
  plan: string;
  trial_ends_at: string | null;
  trial_used?: boolean;
  stripe_status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  cancel_at: string | null;
}

function fmt(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export default function BillingPage() {
  const { orgId, plan: orgPlan, refetch: refetchOrg } = useOrg();
  const searchParams = useSearchParams();
  const { user } = useUser();

  const [plan, setPlan] = useState<string>("none");
  const [subStatus, setSubStatus] = useState<SubStatus | null>(null);
  const [trialUsed, setTrialUsed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null); // which action is loading
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  // ── fetch org + subscription status ────────────────────────────────────────
  const fetchStatus = useCallback(async () => {
    if (!orgId) return;
    try {
      // Step 1: sync-plan — auto-heals DB from Stripe if plan is out of sync.
      // This fixes the case where webhook never fired but Stripe has an active subscription.
      let syncedPlan: string | null = null;
      try {
        const sync = await api<{ plan: string; synced: boolean; trial_used?: boolean }>(
          `/billing/sync-plan`,
          { method: "POST", body: JSON.stringify({ org_id: orgId }) }
        );
        if (sync.plan && sync.plan !== "none") {
          syncedPlan = sync.plan;
          setPlan(sync.plan);
          if (sync.synced) refetchOrg?.(); // update layout banner
        }
        if (sync.trial_used) setTrialUsed(true);
      } catch {
        // sync-plan is best-effort — Stripe may not be configured
      }

      // Step 2: read org from DB (now up to date after sync-plan)
      const org = await api<{ id: string; name: string; plan: string; trial_ends_at?: string; trial_used?: boolean }>(
        `/organizations/${orgId}`
      );
      const p = org.plan || "none";
      if (org.trial_used) setTrialUsed(true);

      // Never overwrite an optimistic/synced non-"none" plan with "none" from a stale DB read
      setPlan((current) => (p === "none" && current !== "none" ? current : p));

      const effectivePlan = syncedPlan || p;

      // Step 3: fetch Stripe subscription details for the UI status card
      if (effectivePlan !== "none") {
        try {
          const sub = await api<SubStatus>(`/billing/subscription-status/${orgId}`);
          setSubStatus(sub);
          if (sub.trial_used) setTrialUsed(true);
        } catch {
          // non-fatal — Stripe may not be configured in dev
        }
      } else {
        setSubStatus(null);
      }
    } catch {
      // network error — leave plan as-is so we don't flash "None"
    }
  }, [orgId, refetchOrg]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Sync plan from useOrg hook whenever layout-level refetch fires (only upgrade, never downgrade)
  useEffect(() => {
    if (orgPlan && orgPlan !== "none") {
      setPlan(orgPlan);
      // Also fetch full subscription status once we know the plan is active
      fetchStatus();
    }
  }, [orgPlan, fetchStatus]);

  // After Stripe checkout redirect: verify session → write plan to DB immediately
  useEffect(() => {
    if (searchParams.get("success") !== "1" || !orgId) return;

    const pendingPlan = searchParams.get("plan") || "starter";
    const sessionId = searchParams.get("session_id");

    // Step 1: Optimistic update so UI responds instantly
    if (pendingPlan !== "none") {
      setPlan(pendingPlan);
      setSuccessMsg(`You're now on the ${pendingPlan.charAt(0).toUpperCase() + pendingPlan.slice(1)} plan. Welcome!`);
    }

    // Step 2: Call verify-checkout to write the plan to DB directly (no webhook needed)
    if (sessionId) {
      fetch(`${API_URL}/billing/verify-checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ org_id: orgId, session_id: sessionId }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.verified && data.plan && data.plan !== "none") {
            setPlan(data.plan);
            refetchOrg?.();
          }
        })
        .catch(() => {
          // verify-checkout failed — fall through to polling
        });
    }

    // Step 3: Also poll DB in case verify-checkout is slow or webhook fires later
    const timers = [2000, 5000, 10000, 20000].map((ms) =>
      setTimeout(() => {
        refetchOrg?.();
        fetchStatus();
      }, ms)
    );
    return () => timers.forEach(clearTimeout);
  }, [searchParams, orgId, refetchOrg, fetchStatus]);

  // ── helpers ─────────────────────────────────────────────────────────────────
  const post = async (path: string, body: object, label: string) => {
    setActionLoading(label);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Error ${res.status}`);
      return data;
    } finally {
      setActionLoading(null);
    }
  };

  // ── actions ─────────────────────────────────────────────────────────────────
  const upgradeToStarter = async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    const origin = window.location.origin;
    const email = user?.primaryEmailAddress?.emailAddress;
    try {
      const data = await post("/billing/create-checkout-session", {
        org_id: orgId,
        plan: "starter",
        // {CHECKOUT_SESSION_ID} is replaced by Stripe with the real session ID
        success_url: `${origin}/dashboard/billing?success=1&plan=starter&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/dashboard/billing`,
        customer_email: email,
      }, "checkout");
      if (data.url) window.location.href = data.url;
      else setError(data.detail || "Could not start checkout");
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to start checkout");
    } finally {
      setLoading(false);
    }
  };

  const startProTrial = async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await post("/billing/start-pro-trial", { org_id: orgId }, "pro-trial");
      if (data.plan === "pro") {
        setPlan("pro");
        setSubStatus((s) => ({ ...(s ?? {} as SubStatus), trial_ends_at: data.trial_ends_at, plan: "pro", cancel_at_period_end: false, cancel_at: null, stripe_status: null, current_period_end: null }));
        setSuccessMsg("Pro trial started! You have 14 days of full access.");
        refetchOrg?.();
      } else {
        setError(data.detail || "Could not start trial");
      }
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to start Pro trial");
    } finally {
      setLoading(false);
    }
  };

  const upgradeToPro = async (annual: boolean) => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    const origin = window.location.origin;
    const email = user?.primaryEmailAddress?.emailAddress;
    try {
      const data = await post("/billing/create-checkout-session", {
        org_id: orgId,
        plan: annual ? "pro_annual" : "pro_monthly",
        success_url: `${origin}/dashboard/billing?success=1&plan=pro&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/dashboard/billing`,
        customer_email: email,
      }, "checkout");
      if (data.url) window.location.href = data.url;
      else setError(data.detail || "Could not start checkout");
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to start checkout");
    } finally {
      setLoading(false);
    }
  };

  const openPortal = async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    const returnUrl = `${window.location.origin}/dashboard/billing`;
    try {
      const data = await post("/billing/create-portal-session", { org_id: orgId, return_url: returnUrl }, "portal");
      if (data.url) window.location.href = data.url;
      else setError(data.detail || "Could not open billing portal");
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to open billing portal");
    } finally {
      setLoading(false);
    }
  };

  const cancelSubscription = async () => {
    if (!orgId) return;
    setShowCancelConfirm(false);
    try {
      const data = await post("/billing/cancel-subscription", { org_id: orgId }, "cancel");
      if (data.immediate) {
        // Trial was cancelled immediately — drop to none right away
        setPlan("none");
        setSubStatus(null);
        setTrialUsed(true); // trial consumed — no second trial
        setSuccessMsg("Trial cancelled. You have not been charged.");
        refetchOrg?.();
      } else {
        setSuccessMsg(
          data.cancel_at
            ? `Subscription cancelled. You'll have access until ${fmt(data.cancel_at)}.`
            : "Subscription cancellation scheduled."
        );
        await fetchStatus();
        refetchOrg?.();
      }
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to cancel subscription");
    }
  };

  const reactivateSubscription = async () => {
    if (!orgId) return;
    try {
      await post("/billing/reactivate-subscription", { org_id: orgId }, "reactivate");
      setSuccessMsg("Subscription reactivated! You'll continue to be billed normally.");
      await fetchStatus();
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to reactivate subscription");
    }
  };

  const cancelTrial = async () => {
    if (!orgId) return;
    setShowCancelConfirm(false);
    try {
      await post("/billing/cancel-trial", { org_id: orgId }, "cancel-trial");
      setPlan("none");
      setSubStatus(null);
      setTrialUsed(true); // trial consumed — no second trial
      setSuccessMsg("Trial cancelled. You've been moved to the free tier.");
      refetchOrg?.();
    } catch (e: unknown) {
      setError((e as Error).message || "Failed to cancel trial");
    }
  };

  // ── derived state ────────────────────────────────────────────────────────────
  const activePlan = (plan === "none" && orgPlan && orgPlan !== "none") ? orgPlan : plan;
  // Pro no-card trial: plan=pro with trial_ends_at set in our DB
  const isTrialPro = activePlan === "pro" && !!subStatus?.trial_ends_at;
  // Starter Stripe-managed trial: plan=starter and Stripe says status=trialing
  const isTrialStarter = activePlan === "starter" && subStatus?.stripe_status === "trialing";
  const isPaid = activePlan !== "none";
  const isPendingCancel = subStatus?.cancel_at_period_end === true;
  const isAnyLoading = loading || !!actionLoading;

  if (!orgId) return <div className="text-zinc-400">Loading...</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Billing</h1>

      {/* ── Success / Error banners ── */}
      {successMsg && (
        <div className="mb-4 p-4 rounded-lg bg-emerald-950/50 border border-emerald-700 text-emerald-200 text-sm flex justify-between items-start gap-4">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-white shrink-0">✕</button>
        </div>
      )}
      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-950/50 border border-red-800 text-red-200 text-sm flex justify-between items-start gap-4">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-white shrink-0">✕</button>
        </div>
      )}

      <div className="space-y-6">
        {/* ── Current plan card ── */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 space-y-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">Current plan</p>
            <div className="mt-1 flex items-center gap-3">
              <p className="text-2xl font-bold text-white capitalize">{activePlan}</p>
              {isPendingCancel && (
                <span className="rounded-full bg-amber-900/50 border border-amber-700 px-2.5 py-0.5 text-xs text-amber-300">
                  Cancels {fmt(subStatus?.cancel_at)}
                </span>
              )}
              {(isTrialPro || isTrialStarter) && (
                <span className="rounded-full bg-violet-900/50 border border-violet-700 px-2.5 py-0.5 text-xs text-violet-300">
                  Free trial
                </span>
              )}
            </div>
          </div>

          {/* Plan description */}
          <p className="text-sm text-zinc-400">
            {activePlan === "none" && !trialUsed && "Subscribe to get started. Try Starter free for 14 days (card required), or start a Pro trial — no card needed."}
            {activePlan === "none" && trialUsed && "You've already used your free trial. Subscribe to get full access."}
            {activePlan === "starter" && !isTrialStarter && "Up to 3 knowledge sources, 500 conversations/month. Upgrade to Pro for 20 sources, 5,000 conversations/month, and no branding."}
            {activePlan === "starter" && isTrialStarter && "You're on the Starter free trial — no charge yet. Your trial ends on the date below. Cancel anytime before then and you won't be charged."}
            {activePlan === "pro" && !isTrialPro && "Up to 20 sources, 5,000 conversations/month, full analytics, webhooks, domain allowlist, no branding."}
            {activePlan === "pro" && isTrialPro && "Pro trial — full access to all Pro features. Subscribe before the trial ends to keep access."}
            {activePlan === "business" && "Custom limits, SSO, SLA, and dedicated support."}
          </p>

          {/* Trial end date — Starter Stripe trial */}
          {isTrialStarter && subStatus?.current_period_end && (
            <div className="flex items-center gap-2 text-sm text-amber-400">
              <span>⏰</span>
              <span>Trial ends <strong>{fmt(subStatus.current_period_end)}</strong> — cancel before then to avoid being charged $19/mo.</span>
            </div>
          )}

          {/* Trial end date — Pro no-card trial */}
          {isTrialPro && subStatus?.trial_ends_at && (
            <div className="flex items-center gap-2 text-sm text-amber-400">
              <span>⏰</span>
              <span>Trial ends <strong>{fmt(subStatus.trial_ends_at)}</strong> — subscribe before then to keep Pro.</span>
            </div>
          )}

          {/* Billing period info */}
          {subStatus?.current_period_end && !isTrialPro && (
            <div className="text-sm text-zinc-500">
              {isPendingCancel
                ? `Access ends on ${fmt(subStatus.cancel_at || subStatus.current_period_end)}`
                : `Next billing date: ${fmt(subStatus.current_period_end)}`}
            </div>
          )}
        </div>

        {/* ── Action buttons ── */}
        <div className="space-y-3">
          {/* No plan: subscribe options */}
          {activePlan === "none" && !trialUsed && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={upgradeToStarter}
                disabled={isAnyLoading}
                className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-6 py-3 text-sm font-medium text-white transition"
              >
                {isAnyLoading ? "Opening…" : "Start Starter trial — free 14 days, then $19/mo (card required)"}
              </button>
              <button
                type="button"
                onClick={startProTrial}
                disabled={isAnyLoading}
                className="rounded-xl border border-emerald-500 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50 px-6 py-3 text-sm font-medium transition"
              >
                {isAnyLoading ? "Starting…" : "Start Pro trial — 14 days free, no card"}
              </button>
            </div>
          )}

          {/* No plan + trial already used: subscribe at full price only */}
          {activePlan === "none" && trialUsed && (
            <div className="space-y-3">
              <div className="rounded-lg border border-amber-800/50 bg-amber-950/30 p-3 text-sm text-amber-300">
                Your free trial has already been used. You can subscribe directly below.
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={upgradeToStarter}
                  disabled={isAnyLoading}
                  className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-6 py-3 text-sm font-medium text-white transition"
                >
                  {isAnyLoading ? "Opening…" : "Subscribe to Starter — $19/mo"}
                </button>
                <button
                  type="button"
                  onClick={() => upgradeToPro(false)}
                  disabled={isAnyLoading}
                  className="rounded-xl border border-emerald-500 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50 px-6 py-3 text-sm font-medium transition"
                >
                  {isAnyLoading ? "Opening…" : "Subscribe to Pro — $50/mo"}
                </button>
              </div>
            </div>
          )}

          {/* Pro trial: subscribe or cancel trial */}
          {activePlan === "pro" && isTrialPro && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => upgradeToPro(false)}
                disabled={isAnyLoading}
                className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 py-2.5 text-sm font-medium text-white transition"
              >
                Subscribe to Pro — $50/mo
              </button>
              <button
                type="button"
                onClick={() => upgradeToPro(true)}
                disabled={isAnyLoading}
                className="rounded-xl border border-emerald-500 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium transition"
              >
                Pro annually — $500/yr (save 2 months)
              </button>
              <button
                type="button"
                onClick={() => setShowCancelConfirm(true)}
                disabled={isAnyLoading}
                className="rounded-xl border border-zinc-700 text-zinc-400 hover:border-red-700 hover:text-red-400 disabled:opacity-50 px-5 py-2.5 text-sm font-medium transition"
              >
                Cancel trial
              </button>
            </div>
          )}

          {/* Starter: upgrade or manage */}
          {activePlan === "starter" && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => upgradeToPro(false)}
                disabled={isAnyLoading}
                className="rounded-xl border border-violet-500 text-violet-400 hover:bg-violet-500/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium transition"
              >
                Upgrade to Pro — $50/mo
              </button>
              <button
                type="button"
                onClick={() => upgradeToPro(true)}
                disabled={isAnyLoading}
                className="rounded-xl border border-emerald-500 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium transition"
              >
                Pro annually — $500/yr
              </button>
            </div>
          )}

          {/* Paid plans: manage portal */}
          {isPaid && !isTrialPro && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openPortal}
                disabled={isAnyLoading}
                className="rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 py-2.5 text-sm font-medium text-white transition"
              >
                {isAnyLoading ? "Opening…" : "Manage billing & invoices"}
              </button>

              {/* Reactivate if pending cancel */}
              {isPendingCancel ? (
                <button
                  type="button"
                  onClick={reactivateSubscription}
                  disabled={isAnyLoading}
                  className="rounded-xl border border-emerald-600 text-emerald-400 hover:bg-emerald-600/10 disabled:opacity-50 px-5 py-2.5 text-sm font-medium transition"
                >
                  {actionLoading === "reactivate" ? "Reactivating…" : "Undo cancellation"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(true)}
                  disabled={isAnyLoading}
                  className="rounded-xl border border-zinc-700 text-zinc-400 hover:border-red-700 hover:text-red-400 disabled:opacity-50 px-5 py-2.5 text-sm font-medium transition"
                >
                  {isTrialStarter ? "Cancel trial" : "Cancel subscription"}
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer note ── */}
        <p className="text-zinc-600 text-xs">
          {activePlan === "none"
            ? trialUsed
              ? "Free trial already used. Subscribe to Starter ($19/mo) or Pro ($50/mo) to get full access."
              : "Starter: 14-day free trial, then $19/month (card required). Pro: 14-day free trial, no card — subscribe before it ends to keep Pro access."
            : isPendingCancel
              ? `Your subscription is scheduled to cancel on ${fmt(subStatus?.cancel_at || subStatus?.current_period_end)}. You'll keep access until then.`
              : isTrialPro
                ? "Your Pro trial is active. Subscribe before it ends to continue using Pro features."
                : "Change payment method, view invoices, or switch plans via the billing portal."}
        </p>
      </div>

      {/* ── Cancel confirmation modal ── */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900 p-6 shadow-2xl mx-4">
            <h2 className="text-lg font-semibold text-white mb-2">
              {isTrialPro ? "Cancel Pro trial?" : isTrialStarter ? "Cancel Starter trial?" : "Cancel subscription?"}
            </h2>
            <p className="text-sm text-zinc-400 mb-6">
              {isTrialPro
                ? "Your trial will end immediately and you'll lose Pro access. You can always subscribe again later."
                : isTrialStarter
                  ? "Your Starter trial will be cancelled and you won't be charged. You'll lose access to your sources and conversations. You can subscribe again at any time."
                  : subStatus?.current_period_end
                    ? `You'll keep full access until ${fmt(subStatus.current_period_end)}, then your account will downgrade. No further charges will be made.`
                    : "Your subscription will be cancelled at the end of the current billing period."}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm text-zinc-300 hover:border-zinc-500 transition"
              >
                Keep my plan
              </button>
              <button
                type="button"
                onClick={isTrialPro ? cancelTrial : cancelSubscription}
                className="rounded-xl bg-red-700 hover:bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition"
              >
                {isTrialPro ? "Yes, cancel trial" : isTrialStarter ? "Yes, cancel trial" : "Yes, cancel subscription"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
