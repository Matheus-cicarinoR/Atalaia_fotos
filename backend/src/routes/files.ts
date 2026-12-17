import { Router } from "express";
import { getFileBuffer } from "../lib/storage";

const router = Router();

router.get("/*splat", async (req, res) => {
  try {
    const rawParam = (req.params as Record<string, string | string[]>).splat;
    const key = Array.isArray(rawParam) ? rawParam.join("/") : String(rawParam || "");
    if (!key) {
      res.status(400).json({ error: "Chave de arquivo ausente" });
      return;
    }

    const buffer = await getFileBuffer(key);
    if (!buffer) {
      res.status(404).json({ error: "Arquivo não encontrado" });
      return;
    }

    const ext = key.split(".").pop()?.toLowerCase();
    const contentType =
      ext === "png"
        ? "image/png"
        : ext === "webp"
          ? "image/webp"
          : ext === "svg"
            ? "image/svg+xml"
            : "image/jpeg";

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.send(buffer);
  } catch (err) {
    console.error("File serve error:", err);
    res.status(500).json({ error: "Erro ao carregar arquivo" });
  }
});

export default router;
