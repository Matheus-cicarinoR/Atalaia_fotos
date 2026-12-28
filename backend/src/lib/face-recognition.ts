import crypto from "crypto";
import { prisma } from "./prisma";

const FACE_SERVICE_URL = process.env.FACE_SERVICE_URL || "http://face-service:8000";

interface ExtractedFace {
  embedding: number[];
  bbox: number[];
  det_score: number;
}

/**
 * Envia uma imagem para o microserviço InsightFace e retorna os embeddings encontrados.
 */
export async function extractFaceEmbeddings(
  imageBuffer: Buffer,
  filename = "image.jpg"
): Promise<ExtractedFace[]> {
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(imageBuffer)], { type: "image/jpeg" });
  formData.append("file", blob, filename);

  const response = await fetch(`${FACE_SERVICE_URL}/extract`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Face service responded with ${response.status}`);
  }

  const data = (await response.json()) as { faces?: ExtractedFace[] };
  return data.faces ?? [];
}

/**
 * Indexa em segundo plano os rostos de uma foto recém-enviada.
 */
export async function indexPhotoFaces(params: {
  tenantId: string;
  galleryId: string;
  photoId: string;
  imageBuffer: Buffer;
  filename: string;
}): Promise<void> {
  try {
    const faces = await extractFaceEmbeddings(params.imageBuffer, params.filename);
    if (faces.length === 0) return;

    for (const face of faces) {
      const id = crypto.randomUUID();
      const vectorLiteral = `[${face.embedding.join(",")}]`;

      await prisma.$executeRaw`
        INSERT INTO "FaceEmbedding" ("id", "tenantId", "galleryId", "photoId", "embedding", "bbox", "createdAt")
        VALUES (${id}, ${params.tenantId}, ${params.galleryId}, ${params.photoId}, ${vectorLiteral}::vector, ${face.bbox}, NOW())
      `;
    }
  } catch (err) {
    console.warn(`[FaceRecognition] Falha ao indexar rostos da foto ${params.photoId}:`, err);
  }
}

/**
 * Busca fotos de uma galeria que contenham o rosto da selfie enviada.
 * Usa distância de cosseno (<=>) no pgvector; quanto menor, mais parecido.
 */
export async function searchFacesInGallery(params: {
  galleryId: string;
  selfieBuffer: Buffer;
  maxDistance?: number;
  limit?: number;
}): Promise<Array<{ photoId: string; distance: number }>> {
  const faces = await extractFaceEmbeddings(params.selfieBuffer, "selfie.jpg");
  if (faces.length === 0) {
    return [];
  }

  // Usa o rosto principal (maior score de detecção) da selfie
  const primaryFace = faces.sort((a, b) => b.det_score - a.det_score)[0];
  const vectorLiteral = `[${primaryFace.embedding.join(",")}]`;
  const maxDistance = params.maxDistance ?? 0.55;
  const limit = params.limit ?? 100;

  const matches = await prisma.$queryRaw<Array<{ photoId: string; distance: number }>>`
    SELECT "photoId", MIN("embedding" <=> ${vectorLiteral}::vector) AS distance
    FROM "FaceEmbedding"
    WHERE "galleryId" = ${params.galleryId}
    GROUP BY "photoId"
    HAVING MIN("embedding" <=> ${vectorLiteral}::vector) <= ${maxDistance}
    ORDER BY distance ASC
    LIMIT ${limit}
  `;

  return matches;
}
