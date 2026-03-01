"use client";

import { useOrganization, useUser } from "@clerk/nextjs";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function useOrg() {
  const { organization, isLoaded: orgLoaded } = useOrganization();
  const { user, isLoaded: userLoaded } = useUser();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [plan, setPlan] = useState<string>("none");
  const [clerkReady, setClerkReady] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);

  const refetch = useCallback(() => {
    if (!orgLoaded || !userLoaded) return;
    if (organization?.id) {
      const params = new URLSearchParams({ name: organization.name || "My Org" });
      if (user?.id) params.set("user_id", user.id);
      api<{ id: string; name: string; plan?: string }>(
        `/organizations/by-clerk/${organization.id}?${params}`
      )
        .then((r) => { setOrgId(r.id); setPlan(r.plan || "none"); setOrgError(null); })
        .catch((e) => setOrgError(e?.message || "Could not reach API"));
    } else if (user?.id) {
      api<{ id: string; name?: string; plan?: string }>(
        `/organizations/by-user/${user.id}?name=${encodeURIComponent("My Org")}`
      )
        .then((r) => { setOrgId(r.id); setPlan(r.plan || "none"); setOrgError(null); })
        .catch((e) => setOrgError(e?.message || "Could not reach API"));
    }
  }, [orgLoaded, userLoaded, organization?.id, organization?.name, user?.id]);

  useEffect(() => {
    if (!orgLoaded || !userLoaded) return;
    setClerkReady(true);
    setOrgError(null);
    if (organization?.id) {
      const params = new URLSearchParams({ name: organization.name || "My Org" });
      if (user?.id) params.set("user_id", user.id);
      api<{ id: string; name: string; plan?: string }>(
        `/organizations/by-clerk/${organization.id}?${params}`
      )
        .then((r) => { setOrgId(r.id); setPlan(r.plan || "none"); setOrgError(null); })
        .catch((e) => setOrgError(e?.message || "Could not reach API"));
    } else if (user?.id) {
      api<{ id: string; name?: string; plan?: string }>(
        `/organizations/by-user/${user.id}?name=${encodeURIComponent("My Org")}`
      )
        .then((r) => { setOrgId(r.id); setPlan(r.plan || "none"); setOrgError(null); })
        .catch((e) => setOrgError(e?.message || "Could not reach API"));
    }
  }, [orgLoaded, userLoaded, organization?.id, organization?.name, user?.id]);

  // Refetch plan when user returns to tab (e.g. after Stripe checkout redirect)
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && orgId) refetch();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [orgId, refetch]);

  return { orgId, plan, clerkReady, orgError, apiUrl: API_URL, refetch };
}
