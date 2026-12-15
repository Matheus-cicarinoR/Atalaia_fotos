import { NextRequest, NextResponse } from "next/server";
import { getMasterSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const competence = searchParams.get("competence");
  const status = searchParams.get("status");

  const invoices = await prisma.invoice.findMany({
    where: {
      ...(competence ? { competence } : {}),
      ...(status && status !== "ALL" ? { status: status as "PENDING" | "PAID" | "OVERDUE" } : {}),
    },
    include: {
      tenant: {
        select: { id: true, name: true, slug: true, planName: true },
      },
    },
    orderBy: [{ competence: "desc" }, { createdAt: "desc" }],
  });

  const formatted = invoices.map((inv) => ({
    ...inv,
    baseAmount: Number(inv.baseAmount),
    extraUserPrice: Number(inv.extraUserPrice),
    totalAmount: Number(inv.totalAmount),
  }));

  const totalReceived = formatted
    .filter((i) => i.status === "PAID")
    .reduce((acc, i) => acc + i.totalAmount, 0);
  const totalPending = formatted
    .filter((i) => i.status === "PENDING")
    .reduce((acc, i) => acc + i.totalAmount, 0);
  const totalOverdue = formatted
    .filter((i) => i.status === "OVERDUE")
    .reduce((acc, i) => acc + i.totalAmount, 0);

  return NextResponse.json({
    invoices: formatted,
    kpis: {
      totalReceived,
      totalPending,
      totalOverdue,
    },
  });
}

export async function POST(req: NextRequest) {
  const master = await getMasterSession();
  if (!master) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const { competence } = await req.json();
    const targetCompetence =
      competence || new Date().toISOString().slice(0, 7); // YYYY-MM

    const tenants = await prisma.tenant.findMany({
      where: { status: { in: ["ACTIVE", "TRIAL"] } },
      include: {
        _count: {
          select: { users: { where: { active: true } } },
        },
      },
    });

    const [year, month] = targetCompetence.split("-").map(Number);
    const dueDate = new Date(year, month - 1, 10);

    let generated = 0;

    for (const tenant of tenants) {
      const existing = await prisma.invoice.findUnique({
        where: {
          tenantId_competence: {
            tenantId: tenant.id,
            competence: targetCompetence,
          },
        },
      });

      if (existing) continue;

      const activeUsers = tenant._count.users;
      const extraUsers = Math.max(0, activeUsers - tenant.includedUsers);
      const baseAmount = Number(tenant.basePrice);
      const extraUserPrice = Number(tenant.pricePerExtraUser);
      const totalAmount = baseAmount + extraUsers * extraUserPrice;

      await prisma.invoice.create({
        data: {
          tenantId: tenant.id,
          competence: targetCompetence,
          baseAmount,
          activeUsers,
          includedUsers: tenant.includedUsers,
          extraUsers,
          extraUserPrice,
          totalAmount,
          status: "PENDING",
          dueDate,
        },
      });
      generated++;
    }

    return NextResponse.json({ ok: true, generated, competence: targetCompetence });
  } catch (err) {
    console.error("Generate invoices error:", err);
    return NextResponse.json(
      { error: "Erro ao gerar mensalidades." },
      { status: 500 }
    );
  }
}
