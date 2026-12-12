import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientSession } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const session = await getClientSession(slug);

  const gallery = await prisma.gallery.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      clientName: true,
      packageLimit: true,
      extraPhotoPrice: true,
      studioWhatsapp: true,
      status: true,
      coverPhotoUrl: true,
      expiresAt: true,
      finalizedAt: true,
    },
  });

  if (!gallery) {
    return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
  }

  // Se não autenticado, retorna apenas dados públicos mínimos para a tela de login
  if (!session || session.galleryId !== gallery.id) {
    return NextResponse.json({
      authenticated: false,
      gallery: {
        title: gallery.title,
        clientName: gallery.clientName,
        coverPhotoUrl: gallery.coverPhotoUrl,
        expiresAt: gallery.expiresAt,
      },
    });
  }

  const photos = await prisma.photo.findMany({
    where: { galleryId: gallery.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      originalFilename: true,
      storageKey: true,
      thumbnailKey: true,
      width: true,
      height: true,
      selected: true,
      clientComment: true,
    },
  });

  const editedPhotos = await prisma.editedPhoto.findMany({
    where: { galleryId: gallery.id },
    orderBy: [{ createdAt: "asc" }],
    select: {
      id: true,
      originalFilename: true,
      storageKey: true,
      thumbnailKey: true,
      width: true,
      height: true,
    },
  });

  const settings = await prisma.studioSettings.findUnique({
    where: { id: "default" },
    select: { studioName: true, whatsapp: true },
  });

  return NextResponse.json({
    authenticated: true,
    studioName: settings?.studioName || "Estúdio Fotográfico",
    studioWhatsapp: gallery.studioWhatsapp || settings?.whatsapp || "",
    gallery: {
      ...gallery,
      extraPhotoPrice: Number(gallery.extraPhotoPrice),
    },
    photos,
    editedPhotos,
  });
}
