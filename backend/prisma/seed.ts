import { PrismaClient, UserRole, TenantStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const defaultSlug = "estudio-padrao";
  let tenant = await prisma.tenant.findUnique({ where: { slug: defaultSlug } });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Estúdio Padrão",
        slug: defaultSlug,
        status: TenantStatus.ACTIVE,
        planName: "Pro",
        basePrice: 147.0,
        includedUsers: 3,
        pricePerExtraUser: 29.0,
        maxUsers: 10,
        maxGalleries: 200,
        maxStorageMb: 51200,
        allowCustomDomain: true,
        allowExtraPhotoSales: true,
      },
    });
    console.log(`Created default tenant: ${tenant.slug} (${tenant.id})`);
  }

  const adminEmail = process.env.ADMIN_EMAIL || "fotografo@estudio.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

  const existingUser = await prisma.user.findUnique({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: adminEmail,
      },
    },
  });

  if (!existingUser) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        name: "Administrador do Estúdio",
        email: adminEmail,
        passwordHash,
        role: UserRole.TENANT_ADMIN,
        active: true,
      },
    });
    console.log(`Created default TENANT_ADMIN user: ${adminEmail}`);
  }

  const existingSettings = await prisma.studioSettings.findUnique({
    where: { tenantId: tenant.id },
  });

  if (!existingSettings) {
    await prisma.studioSettings.create({
      data: {
        tenantId: tenant.id,
        studioName: tenant.name,
        watermarkText: tenant.watermarkText,
      },
    });
    console.log(`Created default StudioSettings for ${tenant.slug}`);
  }
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
