import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientSession } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const session = await getClientSession(slug);
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const gallery = await prisma.gallery.findUnique({
      where: { id: session.galleryId },
      include: {
        photos: {
          where: { selected: true },
          select: { originalFilename: true, clientComment: true },
        },
      },
    });

    if (!gallery) {
      return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
    }

    if (gallery.status !== "FINALIZADA") {
      await prisma.gallery.update({
        where: { id: gallery.id },
        data: {
          status: "FINALIZADA",
          finalizedAt: new Date(),
        },
      });
    }

    const selectedCount = gallery.photos.length;
    const extraCount = Math.max(0, selectedCount - gallery.packageLimit);
    const extraValue = extraCount * Number(gallery.extraPhotoPrice);

    return NextResponse.json({
      ok: true,
      selectedCount,
      packageLimit: gallery.packageLimit,
      extraCount,
      extraValue,
    });
  } catch (error) {
    console.error("Erro ao finalizar seleção:", error);
    return NextResponse.json({ error: "Erro ao finalizar seleção." }, { status: 500 });
  }
}
