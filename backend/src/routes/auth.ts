import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import {
  ADMIN_COOKIE_NAME,
  getAdminSessionFromReq,
  signAdminToken,
} from "../lib/auth";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password, tenantSlug } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: "Email e senha são obrigatórios" });
      return;
    }

    const user = await prisma.user.findFirst({
      where: {
        email: String(email).trim().toLowerCase(),
        active: true,
        ...(tenantSlug ? { tenant: { slug: String(tenantSlug) } } : {}),
      },
      include: { tenant: true },
    });

    if (!user) {
      res.status(401).json({ error: "Credenciais inválidas" });
      return;
    }

    if (user.tenant.status === "SUSPENDED") {
      res.status(403).json({ error: "Conta do estúdio suspensa. Entre em contato com o suporte." });
      return;
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Credenciais inválidas" });
      return;
    }

    const token = await signAdminToken({
      userId: user.id,
      tenantId: user.tenant.id,
      tenantSlug: user.tenant.slug,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    res.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantSlug: user.tenant.slug,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Erro ao realizar login" });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

router.get("/me", async (req, res) => {
  const session = await getAdminSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: "Não autenticado" });
    return;
  }
  res.json({ user: session });
});

export default router;
