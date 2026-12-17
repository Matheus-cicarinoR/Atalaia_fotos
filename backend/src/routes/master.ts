import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import {
  ADMIN_COOKIE_NAME,
  MASTER_COOKIE_NAME,
  signAdminToken,
  signMasterToken,
} from "../lib/auth";
import { requireMasterAuth } from "../middleware/auth";

const router = Router();

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const expectedEmail = process.env.SUPER_ADMIN_EMAIL || "master@atalaia.com";
  const expectedPassword = process.env.SUPER_ADMIN_PASSWORD || "master123";

  if (email !== expectedEmail || password !== expectedPassword) {
    res.status(401).json({ error: "Credenciais inválidas" });
    return;
  }

  const token = await signMasterToken(email);
  res.cookie(MASTER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  res.json({ ok: true });
});

router.post("/auth/logout", (_req, res) => {
  res.clearCookie(MASTER_COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

router.post("/impersonate/exit", requireMasterAuth, (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: "/" });
  res.json({ ok: true, redirectTo: "/master/tenants" });
});

router.get("/stats", requireMasterAuth, async (_req, res) => {
  const [totalTenants, activeTenants, trialTenants, suspendedTenants, totalGalleries, storageAgg, mrrAgg] =
    await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { status: "ACTIVE" } }),
      prisma.tenant.count({ where: { status: "TRIAL" } }),
      prisma.tenant.count({ where: { status: "SUSPENDED" } }),
      prisma.gallery.count(),
      prisma.photo.aggregate({ _sum: { sizeBytes: true } }),
      prisma.tenant.aggregate({
        where: { status: "ACTIVE" },
        _sum: { basePrice: true },
      }),
    ]);

  const totalStorageBytes = Number(storageAgg._sum.sizeBytes || 0);
  res.json({
    totalTenants,
    activeTenants,
    trialTenants,
    suspendedTenants,
    totalGalleries,
    totalStorageMb: Math.round((totalStorageBytes / (1024 * 1024)) * 100) / 100,
    estimatedMrr: Number(mrrAgg._sum.basePrice || 0),
  });
});

router.get("/tenants", requireMasterAuth, async (_req, res) => {
  try {
    const tenants = await prisma.tenant.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { users: true, galleries: true },
        },
      },
    });
    res.json({ tenants });
  } catch (err) {
    console.error("List tenants error:", err);
    res.status(500).json({ error: "Erro ao listar estúdios", details: String(err) });
  }
});

router.post("/tenants", requireMasterAuth, async (req, res) => {
  try {
    const body = req.body ?? {};
    const { name, slug, adminName, adminEmail, adminPassword } = body;
    if (!name || !slug) {
      res.status(400).json({ error: "Nome e slug são obrigatórios" });
      return;
    }

    const cleanSlug = String(slug).toLowerCase().trim();
    const cleanDomain = body.customDomain ? String(body.customDomain).trim().toLowerCase() : null;

    const existing = await prisma.tenant.findFirst({
      where: {
        OR: [
          { slug: cleanSlug },
          ...(cleanDomain ? [{ customDomain: cleanDomain }] : []),
        ],
      },
    });

    if (existing) {
      res.status(400).json({ error: "Slug ou domínio personalizado já está em uso." });
      return;
    }

    const tenant = await prisma.tenant.create({
      data: {
        name: String(name).trim(),
        slug: cleanSlug,
        customDomain: cleanDomain,
        status: body.status || "TRIAL",
        planName: body.planName || "Essencial",
        basePrice: Number(body.basePrice) || 97,
        includedUsers: Number(body.includedUsers) || 2,
        pricePerExtraUser: Number(body.pricePerExtraUser) || 29,
        maxUsers: Number(body.maxUsers) || 5,
        maxGalleries: Number(body.maxGalleries) || 50,
        maxStorageMb: Number(body.maxStorageMb) || 10240,
        hidePoweredBy: Boolean(body.hidePoweredBy),
        allowCustomDomain: Boolean(body.allowCustomDomain),
        allowExtraPhotoSales: body.allowExtraPhotoSales ?? true,
      },
    });

    await prisma.studioSettings.create({
      data: {
        tenantId: tenant.id,
        studioName: tenant.name,
        watermarkText: tenant.watermarkText,
      },
    });

    if (adminEmail && adminPassword) {
      const passwordHash = await bcrypt.hash(String(adminPassword), 10);
      await prisma.user.create({
        data: {
          tenantId: tenant.id,
          name: adminName ? String(adminName).trim() : `Admin ${tenant.name}`,
          email: String(adminEmail).toLowerCase().trim(),
          passwordHash,
          role: "TENANT_ADMIN",
          active: true,
        },
      });
    }

    res.status(201).json({ tenant });
  } catch (err) {
    console.error("Create tenant error:", err);
    res.status(500).json({ error: "Erro ao criar estúdio" });
  }
});

router.patch("/tenants/:id", requireMasterAuth, async (req, res) => {
  try {
    const id = String(req.params.id);
    const tenant = await prisma.tenant.update({
      where: { id },
      data: req.body,
    });
    res.json({ tenant });
  } catch (err) {
    console.error("Update tenant error:", err);
    res.status(500).json({ error: "Erro ao atualizar estúdio" });
  }
});

router.delete("/tenants/:id", requireMasterAuth, async (req, res) => {
  try {
    const id = String(req.params.id);
    await prisma.tenant.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    console.error("Delete tenant error:", err);
    res.status(500).json({ error: "Erro ao excluir estúdio" });
  }
});

router.post("/tenants/:id/impersonate", requireMasterAuth, async (req, res) => {
  const id = String(req.params.id);
  const tenant = await prisma.tenant.findUnique({ where: { id } });
  if (!tenant) {
    res.status(404).json({ error: "Estúdio não encontrado" });
    return;
  }

  const adminUser = await prisma.user.findFirst({
    where: { tenantId: tenant.id, role: "TENANT_ADMIN", active: true },
  });

  const token = await signAdminToken({
    userId: adminUser?.id || `impersonated-${tenant.id}`,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    email: adminUser?.email || req.masterSession!.email,
    name: adminUser?.name || `Master (${tenant.name})`,
    role: "TENANT_ADMIN",
    impersonatedByMaster: true,
  });

  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 4,
  });

  res.json({ ok: true, redirectTo: `/app/${tenant.slug}` });
});

router.get("/invoices", requireMasterAuth, async (req, res) => {
  const { competence, status } = req.query;
  const invoices = await prisma.invoice.findMany({
    where: {
      ...(competence ? { competence: String(competence) } : {}),
      ...(status ? { status: status as "PENDING" | "PAID" | "OVERDUE" } : {}),
    },
    include: { tenant: { select: { id: true, name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ invoices });
});

router.post("/invoices", requireMasterAuth, async (req, res) => {
  const { competence } = req.body ?? {};
  const month =
    competence ||
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

  const tenants = await prisma.tenant.findMany({
    where: { status: { in: ["ACTIVE", "TRIAL"] } },
    include: { _count: { select: { users: { where: { active: true } } } } },
  });

  const created = [];
  for (const tenant of tenants) {
    const existing = await prisma.invoice.findUnique({
      where: { tenantId_competence: { tenantId: tenant.id, competence: month } },
    });
    if (existing) continue;

    const activeUsers = tenant._count.users;
    const extraUsers = Math.max(0, activeUsers - tenant.includedUsers);
    const totalAmount = Number(tenant.basePrice) + extraUsers * Number(tenant.pricePerExtraUser);

    const inv = await prisma.invoice.create({
      data: {
        tenantId: tenant.id,
        competence: month,
        baseAmount: tenant.basePrice,
        activeUsers,
        includedUsers: tenant.includedUsers,
        extraUsers,
        extraUserPrice: tenant.pricePerExtraUser,
        totalAmount,
        status: "PENDING",
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    created.push(inv);
  }

  res.status(201).json({ createdCount: created.length, invoices: created });
});

router.patch("/invoices/:id", requireMasterAuth, async (req, res) => {
  const id = String(req.params.id);
  const { status } = req.body ?? {};
  const invoice = await prisma.invoice.update({
    where: { id },
    data: {
      status,
      paidAt: status === "PAID" ? new Date() : null,
    },
  });
  res.json({ invoice });
});

export default router;
