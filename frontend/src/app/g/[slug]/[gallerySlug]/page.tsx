import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function TenantClientGalleryPage({
  params,
}: {
  params: Promise<{ slug: string; gallerySlug: string }>;
}) {
  const { slug, gallerySlug } = await params;

  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });

  if (!tenant || tenant.status === "SUSPENDED") {
    notFound();
  }

  const gallery = await prisma.gallery.findFirst({
    where: {
      tenantId: tenant.id,
      slug: gallerySlug,
    },
    select: { slug: true },
  });

  if (!gallery) {
    notFound();
  }

  redirect(`/galeria/${gallery.slug}`);
}
