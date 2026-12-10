import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { processUploadedPhoto } from "@/lib/image-processor";
import { uploadFile, getFileBuffer, deleteFile } from "@/lib/storage";
import crypto from "crypto";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id: galleryId } = await params;
    const gallery = await prisma.gallery.findUnique({ where: { id: galleryId } });
    if (!gallery) {
      return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
    }

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];
    if (!files || files.length === 0) {
      return NextResponse.json({ error: "Nenhum arquivo enviado." }, { status: 400 });
    }

    const settings = await prisma.studioSettings.findUnique({
      where: { id: "default" },
    });

    let watermarkImageBuffer: Buffer | null = null;
    if (settings?.watermarkType === "image" && settings.watermarkImageUrl) {
      watermarkImageBuffer = await getFileBuffer(settings.watermarkImageUrl);
    }

    const createdPhotos = [];

    for (const file of files) {
      const originalFilename = file.name || `foto-${Date.now()}.jpg`;
      const inputBuffer = Buffer.from(await file.arrayBuffer());

      const processed = await processUploadedPhoto(inputBuffer, {
        type: (settings?.watermarkType as "text" | "image") || "text",
        text: settings?.watermarkText || "PROVA - NÃO COPIAR",
        imageBuffer: watermarkImageBuffer,
        position: (settings?.watermarkPosition as "center" | "diagonal") || "diagonal",
        opacity: settings?.watermarkOpacity ?? 0.35,
      });

      const uid = crypto.randomBytes(6).toString("hex");
      const storageKey = `galleries/${galleryId}/${uid}-web.webp`;
      const thumbnailKey = `galleries/${galleryId}/${uid}-thumb.webp`;

      await uploadFile(storageKey, processed.webBuffer, "image/webp");
      await uploadFile(thumbnailKey, processed.thumbBuffer, "image/webp");

      const photo = await prisma.photo.create({
        data: {
          galleryId,
          originalFilename,
          storageKey,
          thumbnailKey,
          width: processed.width,
          height: processed.height,
        },
      });

      createdPhotos.push(photo);
    }

    // Define capa automática se a galeria ainda não tiver
    if (!gallery.coverPhotoUrl && createdPhotos.length > 0) {
      await prisma.gallery.update({
        where: { id: galleryId },
        data: { coverPhotoUrl: `/api/files/${createdPhotos[0].storageKey}` },
      });
    }

    return NextResponse.json({ photos: createdPhotos }, { status: 201 });
  } catch (error) {
    console.error("Erro no upload:", error);
    return NextResponse.json({ error: "Erro ao processar upload." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { id: galleryId } = await params;
    const { photoId } = await req.json();

    const photo = await prisma.photo.findFirst({
      where: { id: photoId, galleryId },
    });

    if (!photo) {
      return NextResponse.json({ error: "Foto não encontrada." }, { status: 404 });
    }

    await deleteFile(photo.storageKey);
    await deleteFile(photo.thumbnailKey);
    await prisma.photo.delete({ where: { id: photoId } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro ao excluir foto:", error);
    return NextResponse.json({ error: "Erro ao excluir foto." }, { status: 500 });
  }
}
