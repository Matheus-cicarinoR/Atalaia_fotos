import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { uploadFile } from "@/lib/storage";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  let settings = await prisma.studioSettings.findUnique({
    where: { tenantId: session.tenantId },
  });

  if (!settings) {
    settings = await prisma.studioSettings.create({
      data: { tenantId: session.tenantId },
    });
  }

  return NextResponse.json(settings);
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let studioName = "Meu Estúdio Fotográfico";
    let whatsapp = "";
    let watermarkType = "text";
    let watermarkText = "PROVA - NÃO COPIAR";
    let watermarkPosition = "diagonal";
    let watermarkOpacity = 0.35;
    let watermarkImageUrl: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      studioName = String(formData.get("studioName") || studioName);
      whatsapp = String(formData.get("whatsapp") || "");
      watermarkType = String(formData.get("watermarkType") || "text");
      watermarkText = String(formData.get("watermarkText") || watermarkText);
      watermarkPosition = String(formData.get("watermarkPosition") || "diagonal");
      watermarkOpacity = parseFloat(String(formData.get("watermarkOpacity") || "0.35"));

      const file = formData.get("watermarkImage") as File | null;
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const key = `tenants/${session.tenantId}/settings/watermark-${Date.now()}.png`;
        await uploadFile(key, buffer, "image/png");
        watermarkImageUrl = key;
      }
    } else {
      const body = await req.json();
      studioName = body.studioName ?? studioName;
      whatsapp = body.whatsapp ?? whatsapp;
      watermarkType = body.watermarkType ?? watermarkType;
      watermarkText = body.watermarkText ?? watermarkText;
      watermarkPosition = body.watermarkPosition ?? watermarkPosition;
      watermarkOpacity = Number(body.watermarkOpacity ?? watermarkOpacity);
    }

    const updated = await prisma.studioSettings.upsert({
      where: { tenantId: session.tenantId },
      update: {
        studioName,
        whatsapp,
        watermarkType,
        watermarkText,
        watermarkPosition,
        watermarkOpacity,
        ...(watermarkImageUrl ? { watermarkImageUrl } : {}),
      },
      create: {
        tenantId: session.tenantId,
        studioName,
        whatsapp,
        watermarkType,
        watermarkText,
        watermarkPosition,
        watermarkOpacity,
        watermarkImageUrl: watermarkImageUrl ?? null,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Erro ao salvar configurações:", error);
    return NextResponse.json({ error: "Erro ao salvar configurações." }, { status: 500 });
  }
}
