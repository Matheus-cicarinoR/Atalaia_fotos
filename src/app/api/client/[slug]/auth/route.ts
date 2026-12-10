import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signClientToken, getClientCookieName } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { pin } = await req.json();

    const gallery = await prisma.gallery.findUnique({
      where: { slug },
    });

    if (!gallery) {
      return NextResponse.json({ error: "Galeria não encontrada." }, { status: 404 });
    }

    if (gallery.expiresAt && new Date(gallery.expiresAt) < new Date()) {
      return NextResponse.json(
        { error: "Esta galeria expirou. Entre em contato com o estúdio." },
        { status: 403 }
      );
    }

    if (gallery.accessPin !== String(pin).trim()) {
      return NextResponse.json({ error: "Senha/PIN incorreto." }, { status: 401 });
    }

    const token = await signClientToken(gallery.id, gallery.slug);
    const response = NextResponse.json({ ok: true });

    response.cookies.set(getClientCookieName(slug), token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Erro ao autenticar." }, { status: 400 });
  }
}
