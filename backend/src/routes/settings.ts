import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireTenantAuth } from "../middleware/auth";

const router = Router();

router.get("/", requireTenantAuth, async (req, res) => {
  const { tenantId } = req.tenantSession!;
  const settings = await prisma.studioSettings.findUnique({ where: { tenantId } });
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  res.json({ settings, tenant });
});

router.patch("/", requireTenantAuth, async (req, res) => {
  const { tenantId } = req.tenantSession!;
  const settings = await prisma.studioSettings.upsert({
    where: { tenantId },
    update: req.body,
    create: { tenantId, ...req.body },
  });
  res.json({ settings });
});

export default router;
