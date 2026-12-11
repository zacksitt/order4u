"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandLogo } from "@/components/order4u/brand-logo";
import { logout } from "@/server/actions/auth";

export function CustomerNav() {
  const pathname = usePathname();
  const mustChange = pathname.startsWith("/customer/change-password");
  const onOrders = pathname.startsWith("/customer/orders") && !pathname.endsWith("/new");
  const onNew = pathname.endsWith("/new");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-[820px] items-center justify-between gap-3 px-4 py-3 md:px-8">
        <Link href="/customer/orders" className="shrink-0">
          <BrandLogo className="h-10" />
        </Link>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1">
          {!mustChange && (
            <>
              <Link
                href="/customer/orders"
                aria-current={onOrders ? "page" : undefined}
                className={`inline-flex min-h-11 items-center px-2 text-xs font-medium ${onOrders ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                My orders
              </Link>
              <Link
                href="/customer/orders/new"
                aria-current={onNew ? "page" : undefined}
                className={`inline-flex min-h-11 items-center px-2 text-xs font-medium ${onNew ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                New order
              </Link>
            </>
          )}
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
