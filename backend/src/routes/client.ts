import { Router } from "express";
import { prisma } from "../lib/prisma";
import {
  CLIENT_COOKIE_PREFIX,
  getClientSessionFromReq,
  signClientToken,
} from "../lib/auth";

const router = Router();

router.post("/:slug/auth", async (req, res) => {
  const slug = String(req.params.slug);
  const { pin } = req.body ?? {};
  const gallery = await prisma.gallery.findFirst({
    where: { slug },
    include: { tenant: true },
  });

  if (!gallery || gallery.accessPin !== String(pin || "").trim()) {
    res.status(401).json({ error: "PIN inválido" });
    return;
  }

  const token = await signClientToken(gallery.id, gallery.slug);
  res.cookie(`${CLIENT_COOKIE_PREFIX}${gallery.slug}`, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  res.json({ ok: true });
});

router.get("/:slug/gallery", async (req, res) => {
  const slug = String(req.params.slug);
  const session = await getClientSessionFromReq(req, slug);
  if (!session) {
    res.status(401).json({ error: "Não autenticado" });
    return;
  }

  const gallery = await prisma.gallery.findUnique({
    where: { id: session.galleryId },
    include: {
      tenant: {
        select: {
          name: true,
          slug: true,
          logoUrl: true,
          primaryColor: true,
          accentColor: true,
          hidePoweredBy: true,
        },
      },
      photos: { orderBy: { sortOrder: "asc" } },
      editedPhotos: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!gallery) {
    res.status(404).json({ error: "Galeria não encontrada" });
    return;
  }

  res.json({ gallery });
});

router.post("/:slug/select", async (req, res) => {
  const slug = String(req.params.slug);
  const session = await getClientSessionFromReq(req, slug);
  if (!session) {
    res.status(401).json({ error: "Não autenticado" });
    return;
  }

  const { photoId, selected } = req.body ?? {};
  const photo = await prisma.photo.updateMany({
    where: { id: String(photoId), galleryId: session.galleryId },
    data: { selected: Boolean(selected) },
  });

  res.json({ updated: photo.count });
});

router.post("/:slug/finalize", async (req, res) => {
  const slug = String(req.params.slug);
  const session = await getClientSessionFromReq(req, slug);
  if (!session) {
    res.status(401).json({ error: "Não autenticado" });
    return;
  }

  const gallery = await prisma.gallery.update({
    where: { id: session.galleryId },
    data: { status: "FINALIZADA", finalizedAt: new Date() },
  });

  res.json({ gallery });
});

export default router;
