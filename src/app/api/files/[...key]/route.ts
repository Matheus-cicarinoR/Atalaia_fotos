import { NextRequest, NextResponse } from "next/server";
import { getFileBuffer } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key } = await params;
    const storageKey = key.join("/");

    if (!storageKey || storageKey.includes("..")) {
      return NextResponse.json({ error: "Caminho inválido." }, { status: 400 });
    }

    const buffer = await getFileBuffer(storageKey);
    if (!buffer) {
      return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });
    }

    const contentType = storageKey.endsWith(".png") ? "image/png" : "image/webp";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Erro ao carregar arquivo." }, { status: 500 });
  }
}
