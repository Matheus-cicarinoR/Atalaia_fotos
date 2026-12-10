import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientSession } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const session = await getClientSession(slug);
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { photoId, selected, clientComment } = await req.json();

    const gallery = await prisma.gallery.findUnique({
      where: { id: session.galleryId },
    });

    if (!gallery) {
      return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
    }

    if (gallery.status === "FINALIZADA") {
      return NextResponse.json(
        { error: "Esta seleção já foi finalizada e não pode ser alterada." },
        { status: 403 }
      );
    }

    const updatedPhoto = await prisma.photo.update({
      where: { id: photoId, galleryId: gallery.id },
      data: {
        ...(selected !== undefined && { selected: Boolean(selected) }),
        ...(clientComment !== undefined && {
          clientComment: clientComment ? String(clientComment).trim() : null,
        }),
      },
    });

    if (gallery.status === "AGUARDANDO") {
      await prisma.gallery.update({
        where: { id: gallery.id },
        data: { status: "EM_SELECAO" },
      });
    }

    return NextResponse.json(updatedPhoto);
  } catch (error) {
    console.error("Erro ao atualizar seleção:", error);
    return NextResponse.json({ error: "Erro ao atualizar seleção." }, { status: 500 });
  }
}
