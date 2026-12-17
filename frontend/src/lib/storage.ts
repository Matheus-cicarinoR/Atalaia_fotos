import fs from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

const STORAGE_TYPE = process.env.STORAGE_TYPE || "local";
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

function getS3Client(): S3Client {
  return new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
  });
}

export async function uploadFile(
  key: string,
  buffer: Buffer,
  contentType = "image/webp"
): Promise<string> {
  if (STORAGE_TYPE === "s3") {
    const bucket = process.env.S3_BUCKET;
    if (!bucket) throw new Error("S3_BUCKET não configurado.");
    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    );
    return key;
  }

  const fullPath = path.join(UPLOAD_DIR, key);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
  return key;
}

export async function getFileBuffer(key: string): Promise<Buffer | null> {
  if (STORAGE_TYPE === "s3") {
    const bucket = process.env.S3_BUCKET;
    if (!bucket) return null;
    try {
      const client = getS3Client();
      const res = await client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
        })
      );
      if (!res.Body) return null;
      const bytes = await res.Body.transformToByteArray();
      return Buffer.from(bytes);
    } catch {
      return null;
    }
  }

  try {
    const fullPath = path.join(UPLOAD_DIR, key);
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}

export async function deleteFile(key: string): Promise<void> {
  if (STORAGE_TYPE === "s3") {
    const bucket = process.env.S3_BUCKET;
    if (!bucket) return;
    const client = getS3Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );
    return;
  }

  try {
    const fullPath = path.join(UPLOAD_DIR, key);
    await fs.unlink(fullPath);
  } catch {
    // Ignora se o arquivo já não existir
  }
}
