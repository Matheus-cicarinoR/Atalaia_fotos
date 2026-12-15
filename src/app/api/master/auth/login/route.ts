import { NextResponse } from "next/server";
import { signMasterToken, getMasterCookieName } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    const expectedEmail = process.env.SUPER_ADMIN_EMAIL || "master@atalaia.com";
    const expectedPassword = process.env.SUPER_ADMIN_PASSWORD || "master123";

    if (
      String(email).trim().toLowerCase() !== expectedEmail.trim().toLowerCase() ||
      String(password) !== expectedPassword
    ) {
      return NextResponse.json(
        { error: "Credenciais de Super Admin inválidas." },
        { status: 401 }
      );
    }

    const token = await signMasterToken(expectedEmail);
    const response = NextResponse.json({ ok: true });

    response.cookies.set(getMasterCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Erro ao autenticar." }, { status: 500 });
  }
}
