"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, OrganizationSwitcher } from "@clerk/nextjs";
import { useOrg } from "./hooks/useOrg";

const nav = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/analytics", label: "Analytics" },
  { href: "/dashboard/sources", label: "Sources" },
  { href: "/dashboard/conversations", label: "Conversations" },
  { href: "/dashboard/escalations", label: "Escalations" },
  { href: "/dashboard/settings", label: "Settings" },
  { href: "/dashboard/billing", label: "Billing" },
  { href: "/dashboard/evals", label: "Evals" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
  const { orgError, apiUrl } = useOrg();

  return (
    <div className="min-h-screen flex">
      <aside className="w-56 border-r border-zinc-800 bg-zinc-950/50 p-4 flex flex-col">
        <Link href="/dashboard" className="text-xl font-bold text-violet-400 mb-6">
          SupportCopilot
        </Link>
        <nav className="flex-1 space-y-1">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`block px-3 py-2 rounded-md text-sm transition ${
                path === n.href || path.startsWith(n.href + "/")
                  ? "bg-violet-600/20 text-violet-400"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-800"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="pt-4 border-t border-zinc-800 space-y-2">
          <OrganizationSwitcher afterCreateOrganizationUrl="/dashboard" afterSelectOrganizationUrl="/dashboard" />
          <UserButton afterSignOutUrl="/" />
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto">
        {orgError && (
          <div className="mb-6 p-4 rounded-lg bg-amber-950/50 border border-amber-800 text-amber-200">
            <p className="font-medium">Could not connect to the API</p>
            <p className="text-sm mt-1 text-amber-200/90">{orgError}</p>
            <p className="text-sm mt-2">
              Set <code className="bg-zinc-800 px-1 rounded">NEXT_PUBLIC_API_URL</code> to your <strong>API</strong> service URL (not the Web app URL), e.g.{" "}
              <code className="bg-zinc-800 px-1 rounded">https://your-api.up.railway.app</code>. Current value:{" "}
              <code className="bg-zinc-800 px-1 rounded break-all">{apiUrl}</code>
            </p>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
