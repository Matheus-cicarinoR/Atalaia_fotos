import { Router } from "express";
import multer from "multer";
import { prisma } from "../lib/prisma";
import { requireTenantAuth } from "../middleware/auth";
import { uploadFile } from "../lib/storage";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.get("/", requireTenantAuth, async (req, res) => {
  const { tenantId } = req.tenantSession!;
  const galleries = await prisma.gallery.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { photos: true, editedPhotos: true } },
    },
  });
  res.json({ galleries });
});

router.post("/", requireTenantAuth, async (req, res) => {
  try {
    const { tenantId } = req.tenantSession!;
    const { title, clientName, slug, accessPin, packageLimit, extraPhotoPrice, studioWhatsapp } =
      req.body ?? {};
    if (!title || !clientName || !slug || !accessPin) {
      res.status(400).json({ error: "Campos obrigatórios: title, clientName, slug, accessPin" });
      return;
    }

    const gallery = await prisma.gallery.create({
      data: {
        tenantId,
        title: String(title),
        clientName: String(clientName),
        slug: String(slug).toLowerCase().trim(),
        accessPin: String(accessPin),
        packageLimit: Number(packageLimit ?? 20),
        extraPhotoPrice: Number(extraPhotoPrice ?? 15),
        studioWhatsapp: String(studioWhatsapp ?? ""),
      },
    });
    res.status(201).json({ gallery });
  } catch (err) {
    console.error("Create gallery error:", err);
    res.status(500).json({ error: "Erro ao criar galeria" });
  }
});

router.get("/:id", requireTenantAuth, async (req, res) => {
  const { tenantId } = req.tenantSession!;
  const id = String(req.params.id);
  const gallery = await prisma.gallery.findFirst({
    where: { id, tenantId },
    include: {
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

router.patch("/:id", requireTenantAuth, async (req, res) => {
  const { tenantId } = req.tenantSession!;
  const id = String(req.params.id);
  const existing = await prisma.gallery.findFirst({ where: { id, tenantId } });
  if (!existing) {
    res.status(404).json({ error: "Galeria não encontrada" });
    return;
  }
  const gallery = await prisma.gallery.update({
    where: { id },
    data: req.body,
  });
  res.json({ gallery });
});

router.delete("/:id", requireTenantAuth, async (req, res) => {
  const { tenantId } = req.tenantSession!;
  const id = String(req.params.id);
  const existing = await prisma.gallery.findFirst({ where: { id, tenantId } });
  if (!existing) {
    res.status(404).json({ error: "Galeria não encontrada" });
    return;
  }
  await prisma.gallery.delete({ where: { id } });
  res.json({ ok: true });
});

router.post("/:id/photos", requireTenantAuth, upload.array("files"), async (req, res) => {
  try {
    const { tenantId } = req.tenantSession!;
    const id = String(req.params.id);
    const gallery = await prisma.gallery.findFirst({ where: { id, tenantId } });
    if (!gallery) {
      res.status(404).json({ error: "Galeria não encontrada" });
      return;
    }

    const files = (req.files as Express.Multer.File[]) || [];
    const created = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const baseKey = `tenants/${tenantId}/galleries/${gallery.id}/${Date.now()}-${file.originalname}`;
      await uploadFile(baseKey, file.buffer, file.mimetype);
      const photo = await prisma.photo.create({
        data: {
          tenantId,
          galleryId: gallery.id,
          originalFilename: file.originalname,
          storageKey: baseKey,
          thumbnailKey: baseKey,
          sizeBytes: file.size,
          sortOrder: i,
        },
      });
      created.push(photo);
    }

    res.status(201).json({ photos: created });
  } catch (err) {
    console.error("Upload photos error:", err);
    res.status(500).json({ error: "Erro ao enviar fotos" });
  }
});

router.post("/:id/edited", requireTenantAuth, upload.array("files"), async (req, res) => {
  try {
    const { tenantId } = req.tenantSession!;
    const id = String(req.params.id);
    const gallery = await prisma.gallery.findFirst({ where: { id, tenantId } });
    if (!gallery) {
      res.status(404).json({ error: "Galeria não encontrada" });
      return;
    }

    const files = (req.files as Express.Multer.File[]) || [];
    const created = [];
    for (const file of files) {
      const key = `tenants/${tenantId}/galleries/${gallery.id}/edited/${Date.now()}-${file.originalname}`;
      await uploadFile(key, file.buffer, file.mimetype);
      const edited = await prisma.editedPhoto.create({
        data: {
          tenantId,
          galleryId: gallery.id,
          originalFilename: file.originalname,
          storageKey: key,
          thumbnailKey: key,
          sizeBytes: file.size,
        },
      });
      created.push(edited);
    }

    res.status(201).json({ editedPhotos: created });
  } catch (err) {
    console.error("Upload edited error:", err);
    res.status(500).json({ error: "Erro ao enviar fotos editadas" });
  }
});

export default router;
