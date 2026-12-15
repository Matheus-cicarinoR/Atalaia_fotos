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
    const { status } = await req.json();

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        status,
        paidAt: status === "PAID" ? new Date() : null,
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("Update invoice error:", err);
    return NextResponse.json(
      { error: "Erro ao atualizar fatura." },
      { status: 500 }
    );
  }
}
