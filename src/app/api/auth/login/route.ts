import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signAdminToken, getAdminCookieName, TenantRole } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password, tenantSlug } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "E-mail e senha são obrigatórios." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        active: true,
        ...(tenantSlug ? { tenant: { slug: String(tenantSlug) } } : {}),
      },
      include: { tenant: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    if (user.tenant.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Conta suspensa. Entre em contato com o suporte.", suspended: true },
        { status: 403 }
      );
    }

    const token = await signAdminToken({
      userId: user.id,
      tenantId: user.tenantId,
      tenantSlug: user.tenant.slug,
      email: user.email,
      name: user.name,
      role: user.role as TenantRole,
      impersonatedByMaster: false,
    });

    const response = NextResponse.json({
      ok: true,
      tenantSlug: user.tenant.slug,
      role: user.role,
    });

    response.cookies.set(getAdminCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Erro ao realizar login." }, { status: 500 });
  }
}
