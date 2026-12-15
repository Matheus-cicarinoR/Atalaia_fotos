import { NextResponse } from "next/server";
import { getMasterSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const [tenants, totalGalleries, photoStorage, editedStorage] = await Promise.all([
    prisma.tenant.findMany({
      select: {
        id: true,
        status: true,
        basePrice: true,
        includedUsers: true,
        pricePerExtraUser: true,
        _count: {
          select: {
            users: { where: { active: true } },
          },
        },
      },
    }),
    prisma.gallery.count(),
    prisma.photo.aggregate({ _sum: { sizeBytes: true } }),
    prisma.editedPhoto.aggregate({ _sum: { sizeBytes: true } }),
  ]);

  const activeTenants = tenants.filter((t) => t.status === "ACTIVE").length;
  const trialTenants = tenants.filter((t) => t.status === "TRIAL").length;
  const suspendedTenants = tenants.filter((t) => t.status === "SUSPENDED").length;

  const estimatedMrr = tenants
    .filter((t) => t.status === "ACTIVE")
    .reduce((acc, t) => {
      const extraUsers = Math.max(0, t._count.users - t.includedUsers);
      return acc + Number(t.basePrice) + extraUsers * Number(t.pricePerExtraUser);
    }, 0);

  const totalBytes =
    (photoStorage._sum.sizeBytes || 0) + (editedStorage._sum.sizeBytes || 0);
  const totalStorageMb = totalBytes / (1024 * 1024);

  return NextResponse.json({
    totalTenants: tenants.length,
    activeTenants,
    trialTenants,
    suspendedTenants,
    totalGalleries,
    totalStorageMb,
    estimatedMrr,
  });
}
