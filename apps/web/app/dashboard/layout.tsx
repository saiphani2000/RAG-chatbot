"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, OrganizationSwitcher } from "@clerk/nextjs";

const nav = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/sources", label: "Sources" },
  { href: "/dashboard/conversations", label: "Conversations" },
  { href: "/dashboard/escalations", label: "Escalations" },
  { href: "/dashboard/settings", label: "Settings" },
  { href: "/dashboard/evals", label: "Evals" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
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
      <main className="flex-1 p-8 overflow-auto">{children}</main>
    </div>
  );
}
