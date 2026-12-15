import { NextRequest, NextResponse } from "next/server";
import {
  getMasterSession,
  signAdminToken,
  getAdminCookieName,
  TenantRole,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: {
      users: {
        where: { active: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: "Estúdio não encontrado." }, { status: 404 });
  }

  const adminUser =
    tenant.users.find((u) => u.role === "TENANT_ADMIN") || tenant.users[0];

  const token = await signAdminToken({
    userId: adminUser?.id || `master-impersonate-${tenant.id}`,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    email: adminUser?.email || master.email,
    name: adminUser?.name || `Master (${tenant.name})`,
    role: (adminUser?.role as TenantRole) || "TENANT_ADMIN",
    impersonatedByMaster: true,
  });

  const response = NextResponse.json({
    ok: true,
    redirectTo: `/app/${tenant.slug}`,
  });

  response.cookies.set(getAdminCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return response;
}
