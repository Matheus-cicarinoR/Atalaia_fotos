import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: session.tenantId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      logoUrl: true,
      primaryColor: true,
      accentColor: true,
      planName: true,
      maxUsers: true,
      maxGalleries: true,
      maxStorageMb: true,
      hidePoweredBy: true,
    },
  });

  return NextResponse.json({
    authenticated: true,
    session,
    tenant,
  });
}
