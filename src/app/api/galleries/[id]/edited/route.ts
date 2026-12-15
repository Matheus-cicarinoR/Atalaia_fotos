import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { uploadFile, deleteFile } from "@/lib/storage";
import sharp from "sharp";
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

    const created = [];

    for (const file of files) {
      const originalFilename = file.name || `editada-${Date.now()}.jpg`;
      const inputBuffer = Buffer.from(await file.arrayBuffer());
      const contentType = file.type || "image/jpeg";

      const meta = await sharp(inputBuffer).rotate().metadata();
      const thumbBuffer = await sharp(inputBuffer)
        .rotate()
        .resize({ width: 500, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      const ext = originalFilename.split(".").pop()?.toLowerCase() || "jpg";
      const uid = crypto.randomBytes(6).toString("hex");
      const storageKey = `galleries/${galleryId}/edited/${uid}.${ext}`;
      const thumbnailKey = `galleries/${galleryId}/edited/${uid}-thumb.webp`;

      await uploadFile(storageKey, inputBuffer, contentType);
      await uploadFile(thumbnailKey, thumbBuffer, "image/webp");

      const photo = await prisma.editedPhoto.create({
        data: {
          tenantId: gallery.tenantId,
          galleryId,
          originalFilename,
          storageKey,
          thumbnailKey,
          width: meta.width || 0,
          height: meta.height || 0,
        },
      });

      created.push(photo);
    }

    if (gallery.status !== "ENTREGUE") {
      await prisma.gallery.update({
        where: { id: galleryId },
        data: { status: "ENTREGUE" },
      });
    }

    return NextResponse.json({ editedPhotos: created }, { status: 201 });
  } catch (error) {
    console.error("Erro no upload de editadas:", error);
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

    const photo = await prisma.editedPhoto.findFirst({
      where: { id: photoId, galleryId },
    });

    if (!photo) {
      return NextResponse.json({ error: "Foto não encontrada." }, { status: 404 });
    }

    await deleteFile(photo.storageKey);
    await deleteFile(photo.thumbnailKey);
    await prisma.editedPhoto.delete({ where: { id: photo.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao excluir foto editada:", error);
    return NextResponse.json({ error: "Erro ao excluir foto editada." }, { status: 500 });
  }
}
