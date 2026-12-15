import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { deleteFile } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const gallery = await prisma.gallery.findFirst({
    where: { id, tenantId: session.tenantId },
    include: {
      photos: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
      editedPhotos: {
        orderBy: [{ createdAt: "asc" }],
      },
    },
  });

  if (!gallery) {
    return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
  }

  return NextResponse.json({
    ...gallery,
    extraPhotoPrice: Number(gallery.extraPhotoPrice),
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.gallery.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
    }

    const updated = await prisma.gallery.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.clientName !== undefined && { clientName: body.clientName }),
        ...(body.accessPin !== undefined && { accessPin: String(body.accessPin) }),
        ...(body.packageLimit !== undefined && { packageLimit: Number(body.packageLimit) }),
        ...(body.extraPhotoPrice !== undefined && {
          extraPhotoPrice: Number(body.extraPhotoPrice),
        }),
        ...(body.studioWhatsapp !== undefined && { studioWhatsapp: body.studioWhatsapp }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.coverPhotoUrl !== undefined && { coverPhotoUrl: body.coverPhotoUrl }),
        ...(body.expiresAt !== undefined && {
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        }),
      },
    });

    return NextResponse.json({
      ...updated,
      extraPhotoPrice: Number(updated.extraPhotoPrice),
    });
  } catch (error) {
    console.error("Erro ao atualizar galeria:", error);
    return NextResponse.json({ error: "Erro ao atualizar galeria." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id } = await params;
    const gallery = await prisma.gallery.findUnique({
      where: { id },
      include: { photos: true, editedPhotos: true },
    });

    if (!gallery) {
      return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
    }

    for (const photo of gallery.photos) {
      await deleteFile(photo.storageKey);
      await deleteFile(photo.thumbnailKey);
    }
    for (const edited of gallery.editedPhotos) {
      await deleteFile(edited.storageKey);
      await deleteFile(edited.thumbnailKey);
    }

    await prisma.gallery.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao excluir galeria:", error);
    return NextResponse.json({ error: "Erro ao excluir galeria." }, { status: 500 });
  }
}
