import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/auth";
import { signedInPath } from "@/lib/signed-in-path";
import { prisma } from "@/server/db";
import type { MembershipRole } from "@prisma/client";

export type StaffSession = {
  userId: string;
  tenantId: string;
  role: MembershipRole;
  email: string;
  name: string;
};

export type SessionOptions = {
  /** Only set for the change-password flow and shared layouts that wrap it. */
  allowMustChangePassword?: boolean;
};

const getSessionAuthState = cache(async (tenantId: string, userId: string, role: MembershipRole) => {
  const row = await prisma.tenantMembership.findUnique({
    where: { tenantId_userId_role: { tenantId, userId, role } },
    select: {
      tenantId: true,
      user: { select: { isActive: true, mustChangePassword: true } },
    },
  });
  if (!row || !row.user.isActive) return null;
  return { mustChangePassword: row.user.mustChangePassword };
});

async function requireSession(opts?: SessionOptions): Promise<StaffSession> {
  const session = await auth();
  if (!session?.user?.id || !session.tenantId || !session.role) {
    redirect("/login");
  }
  const authState = await getSessionAuthState(session.tenantId, session.user.id, session.role);
  if (!authState) {
    redirect("/session-expired");
  }
  if (!opts?.allowMustChangePassword && (session.mustChangePassword || authState.mustChangePassword)) {
    redirect(signedInPath(session.role, true));
  }
  return {
    userId: session.user.id,
    tenantId: session.tenantId,
    role: session.role,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
  };
}

export async function requireSignedIn(opts?: SessionOptions): Promise<StaffSession> {
  return requireSession(opts);
}

export async function requireAgent(opts?: SessionOptions): Promise<StaffSession> {
  const s = await requireSession(opts);
  if (s.role !== "agent") redirect("/login?error=agent");
  return s;
}

export async function requireCargo(opts?: SessionOptions): Promise<StaffSession> {
  const s = await requireSession(opts);
  if (s.role !== "cargo") redirect("/login?error=cargo");
  return s;
}

export async function requireCustomer(opts?: SessionOptions): Promise<StaffSession> {
  const s = await requireSession(opts);
  if (s.role !== "customer") redirect("/login?error=customer");
  return s;
}

export async function requireOrderCreator(opts?: SessionOptions): Promise<StaffSession> {
  const s = await requireSession(opts);
  if (s.role !== "agent" && s.role !== "customer") redirect("/login");
  return s;
}

export async function getOptionalSession(): Promise<StaffSession | null> {
  const session = await auth();
  if (!session?.user?.id || !session.tenantId || !session.role) return null;
  const authState = await getSessionAuthState(session.tenantId, session.user.id, session.role);
  if (!authState) return null;
  return {
    userId: session.user.id,
    tenantId: session.tenantId,
    role: session.role,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
  };
}
