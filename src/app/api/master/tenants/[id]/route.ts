import { NextRequest, NextResponse } from "next/server";
import { getMasterSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();

    const updated = await prisma.tenant.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: String(body.name) }),
        ...(body.slug !== undefined && { slug: String(body.slug) }),
        ...(body.customDomain !== undefined && {
          customDomain: body.customDomain ? String(body.customDomain).trim() : null,
        }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.planName !== undefined && { planName: String(body.planName) }),
        ...(body.basePrice !== undefined && { basePrice: Number(body.basePrice) }),
        ...(body.includedUsers !== undefined && {
          includedUsers: Number(body.includedUsers),
        }),
        ...(body.pricePerExtraUser !== undefined && {
          pricePerExtraUser: Number(body.pricePerExtraUser),
        }),
        ...(body.maxUsers !== undefined && { maxUsers: Number(body.maxUsers) }),
        ...(body.maxGalleries !== undefined && {
          maxGalleries: Number(body.maxGalleries),
        }),
        ...(body.maxStorageMb !== undefined && {
          maxStorageMb: Number(body.maxStorageMb),
        }),
        ...(body.allowCustomDomain !== undefined && {
          allowCustomDomain: Boolean(body.allowCustomDomain),
        }),
        ...(body.allowExtraPhotoSales !== undefined && {
          allowExtraPhotoSales: Boolean(body.allowExtraPhotoSales),
        }),
        ...(body.hidePoweredBy !== undefined && {
          hidePoweredBy: Boolean(body.hidePoweredBy),
        }),
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("Update tenant error:", err);
    return NextResponse.json({ error: "Erro ao atualizar estúdio." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id } = await params;
    await prisma.tenant.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete tenant error:", err);
    return NextResponse.json({ error: "Erro ao excluir estúdio." }, { status: 500 });
  }
}
