"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandLogo } from "@/components/order4u/brand-logo";
import { NotificationBell } from "@/components/order4u/notification-bell";
import { InstallAppButton } from "@/components/order4u/install-app-button";
import { agentFabLink, agentSidebarLinks, isAgentNavActive } from "@/lib/agent-nav-links";
import { cn } from "@/lib/utils";
import { logout } from "@/server/actions/auth";
import type { NotificationFeed } from "@/server/queries/notifications";

export function AgentSidebar({
  shopName,
  notifications,
}: {
  shopName: string;
  notifications: NotificationFeed;
}) {
  const pathname = usePathname();
  const fab = agentFabLink();

  return (
    <aside className="hidden md:flex md:w-56 md:flex-col md:border-r md:border-border md:bg-card md:shrink-0">
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-5">
        <div className="min-w-0">
          <BrandLogo className="h-16" />
          <p className="mt-2 text-sm font-medium">{shopName}</p>
        </div>
        <NotificationBell
          items={notifications.items}
          unreadCount={notifications.unreadCount}
          align="left"
        />
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {agentSidebarLinks().map(({ href, label, icon: Icon }) => {
          const active = isAgentNavActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
              {label}
            </Link>
          );
        })}
        {fab && (
          <Link
            href={fab.href}
            className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            New order
          </Link>
        )}
      </nav>
      <div className="border-t border-border p-3">
        <InstallAppButton className="w-full justify-start" />
      </div>
      <form action={logout} className="border-t border-border p-3">
        <button type="submit" className="w-full rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted">
          Sign out
        </button>
      </form>
    </aside>
  );
}
