import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getMasterSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          users: true,
          galleries: true,
          photos: true,
        },
      },
    },
  });

  const storageByTenant = await prisma.photo.groupBy({
    by: ["tenantId"],
    _sum: { sizeBytes: true },
  });

  const storageMap = new Map(
    storageByTenant.map((s) => [s.tenantId, (s._sum.sizeBytes || 0) / (1024 * 1024)])
  );

  const formatted = tenants.map((t) => ({
    ...t,
    basePrice: Number(t.basePrice),
    pricePerExtraUser: Number(t.pricePerExtraUser),
    usedStorageMb: Number((storageMap.get(t.id) || 0).toFixed(2)),
  }));

  return NextResponse.json(formatted);
}

export async function POST(req: NextRequest) {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      name,
      slug,
      customDomain,
      status,
      planName,
      basePrice,
      includedUsers,
      pricePerExtraUser,
      maxUsers,
      maxGalleries,
      maxStorageMb,
      allowCustomDomain,
      allowExtraPhotoSales,
      hidePoweredBy,
      adminEmail,
      adminPassword,
      adminName,
    } = body;

    if (!name || !slug) {
      return NextResponse.json(
        { error: "Nome e slug do estúdio são obrigatórios." },
        { status: 400 }
      );
    }

    const cleanSlug = String(slug)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/(^-|-$)/g, "");

    const existing = await prisma.tenant.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json(
        { error: "Já existe um estúdio com este slug." },
        { status: 409 }
      );
    }

    const tenant = await prisma.tenant.create({
      data: {
        name: String(name),
        slug: cleanSlug,
        customDomain: customDomain ? String(customDomain).trim() : null,
        status: status || "ACTIVE",
        planName: planName || "Essencial",
        basePrice: Number(basePrice ?? 97),
        includedUsers: Number(includedUsers ?? 2),
        pricePerExtraUser: Number(pricePerExtraUser ?? 29),
        maxUsers: Number(maxUsers ?? 5),
        maxGalleries: Number(maxGalleries ?? 50),
        maxStorageMb: Number(maxStorageMb ?? 10240),
        allowCustomDomain: Boolean(allowCustomDomain),
        allowExtraPhotoSales: allowExtraPhotoSales !== false,
        hidePoweredBy: Boolean(hidePoweredBy),
      },
    });

    await prisma.studioSettings.create({
      data: {
        tenantId: tenant.id,
        studioName: tenant.name,
        watermarkText: tenant.watermarkText,
      },
    });

    if (adminEmail && adminPassword) {
      const passwordHash = await bcrypt.hash(String(adminPassword), 10);
      await prisma.user.create({
        data: {
          tenantId: tenant.id,
          name: adminName || `Admin ${tenant.name}`,
          email: String(adminEmail).trim().toLowerCase(),
          passwordHash,
          role: "TENANT_ADMIN",
          active: true,
        },
      });
    }

    return NextResponse.json(tenant, { status: 201 });
  } catch (err) {
    console.error("Create tenant error:", err);
    return NextResponse.json({ error: "Erro ao criar estúdio." }, { status: 500 });
  }
}
