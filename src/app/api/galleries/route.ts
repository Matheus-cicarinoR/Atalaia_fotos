import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import crypto from "crypto";

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 32);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "ensaio"}-${suffix}`;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const galleries = await prisma.gallery.findMany({
    where: { tenantId: session.tenantId },
    orderBy: { createdAt: "desc" },
    include: {
      photos: {
        select: {
          id: true,
          selected: true,
        },
      },
    },
  });

  const formatted = galleries.map((g) => {
    const totalPhotos = g.photos.length;
    const selectedCount = g.photos.filter((p) => p.selected).length;
    const extraCount = Math.max(0, selectedCount - g.packageLimit);
    const extraValue = extraCount * Number(g.extraPhotoPrice);

    return {
      id: g.id,
      slug: g.slug,
      title: g.title,
      clientName: g.clientName,
      accessPin: g.accessPin,
      packageLimit: g.packageLimit,
      extraPhotoPrice: Number(g.extraPhotoPrice),
      studioWhatsapp: g.studioWhatsapp,
      status: g.status,
      coverPhotoUrl: g.coverPhotoUrl,
      expiresAt: g.expiresAt,
      finalizedAt: g.finalizedAt,
      createdAt: g.createdAt,
      totalPhotos,
      selectedCount,
      extraCount,
      extraValue,
    };
  });

  return NextResponse.json(formatted);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  if (session.role === "ASSISTANT") {
    return NextResponse.json(
      { error: "Assistentes não têm permissão para criar galerias." },
      { status: 403 }
    );
  }

  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: session.tenantId },
      select: { maxGalleries: true, status: true },
    });

    if (!tenant || tenant.status === "SUSPENDED") {
      return NextResponse.json({ error: "Conta suspensa." }, { status: 403 });
    }

    const currentCount = await prisma.gallery.count({
      where: { tenantId: session.tenantId },
    });

    if (currentCount >= tenant.maxGalleries) {
      return NextResponse.json(
        { error: `Limite de galerias do plano atingido (${tenant.maxGalleries}).` },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      title,
      clientName,
      clientId,
      accessPin,
      packageLimit,
      extraPhotoPrice,
      studioWhatsapp,
      expiresAt,
    } = body;

    if (!title || !clientName || !accessPin) {
      return NextResponse.json(
        { error: "Título, Nome do Cliente e Senha/PIN são obrigatórios." },
        { status: 400 }
      );
    }

    const gallery = await prisma.gallery.create({
      data: {
        tenantId: session.tenantId,
        clientId: clientId || null,
        slug: generateSlug(title),
        title,
        clientName,
        accessPin: String(accessPin),
        packageLimit: Number(packageLimit) || 20,
        extraPhotoPrice: Number(extraPhotoPrice) || 15,
        studioWhatsapp: studioWhatsapp || "",
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });

    return NextResponse.json(gallery, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar galeria:", error);
    return NextResponse.json({ error: "Erro ao criar galeria." }, { status: 500 });
  }
}
