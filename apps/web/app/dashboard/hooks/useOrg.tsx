"use client";

import { useOrganization, useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export function useOrg() {
  const { organization, isLoaded: orgLoaded } = useOrganization();
  const { user, isLoaded: userLoaded } = useUser();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [clerkReady, setClerkReady] = useState(false);

  useEffect(() => {
    if (!orgLoaded || !userLoaded) return;
    setClerkReady(true);
    if (organization?.id) {
      const params = new URLSearchParams({ name: organization.name || "My Org" });
      if (user?.id) params.set("user_id", user.id);
      api<{ id: string; name: string }>(
        `/organizations/by-clerk/${organization.id}?${params}`
      ).then((r) => setOrgId(r.id)).catch(() => {});
    } else if (user?.id) {
      api<{ id: string }>(
        `/organizations/by-user/${user.id}?name=${encodeURIComponent("My Org")}`
      ).then((r) => setOrgId(r.id)).catch(() => {});
    }
  }, [orgLoaded, userLoaded, organization?.id, organization?.name, user?.id]);

  // Only return a real DB UUID - never a Clerk ID. Returning null means "still loading".
  return { orgId, clerkReady };
}
