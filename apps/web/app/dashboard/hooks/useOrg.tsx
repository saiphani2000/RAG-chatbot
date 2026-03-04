"use client";

import { useOrganization, useUser } from "@clerk/nextjs";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function fetchOrgAndSyncPlan(
  path: string,
  onResult: (id: string, plan: string) => void,
  onError: (msg: string) => void
) {
  try {
    const r = await api<{ id: string; name?: string; plan?: string }>(path);
    const orgId = r.id;
    let plan = r.plan || "none";

    // Auto-heal: if plan is "none" but Stripe may have an active subscription,
    // call sync-plan to reconcile the DB before rendering.
    if (plan === "none") {
      try {
        const sync = await api<{ plan: string; synced: boolean }>(
          `/billing/sync-plan`,
          { method: "POST", body: JSON.stringify({ org_id: orgId }) }
        );
        if (sync.plan && sync.plan !== "none") {
          plan = sync.plan;
        }
      } catch {
        // sync-plan is best-effort
      }
    }

    onResult(orgId, plan);
  } catch (e: unknown) {
    onError((e as Error)?.message || "Could not reach API");
  }
}

export function useOrg() {
  const { organization, isLoaded: orgLoaded } = useOrganization();
  const { user, isLoaded: userLoaded } = useUser();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [plan, setPlan] = useState<string>("none");
  const [clerkReady, setClerkReady] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);

  const getPath = useCallback(() => {
    if (organization?.id) {
      const params = new URLSearchParams({ name: organization.name || "My Org" });
      if (user?.id) params.set("user_id", user.id);
      return `/organizations/by-clerk/${organization.id}?${params}`;
    } else if (user?.id) {
      return `/organizations/by-user/${user.id}?name=${encodeURIComponent("My Org")}`;
    }
    return null;
  }, [organization?.id, organization?.name, user?.id]);

  const refetch = useCallback(() => {
    if (!orgLoaded || !userLoaded) return;
    const path = getPath();
    if (!path) return;
    fetchOrgAndSyncPlan(
      path,
      (id, p) => { setOrgId(id); setPlan(p); setOrgError(null); },
      (msg) => setOrgError(msg)
    );
  }, [orgLoaded, userLoaded, getPath]);

  useEffect(() => {
    if (!orgLoaded || !userLoaded) return;
    setClerkReady(true);
    setOrgError(null);
    refetch();
  }, [orgLoaded, userLoaded, organization?.id, organization?.name, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Refetch (with sync) when user returns to tab after Stripe checkout
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && orgId) refetch();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [orgId, refetch]);

  return { orgId, plan, clerkReady, orgError, apiUrl: API_URL, refetch };
}
