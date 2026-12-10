import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const ADMIN_COOKIE_NAME = "studio_admin_token";
const CLIENT_COOKIE_PREFIX = "studio_client_";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "dev-secret-change-in-production-min-32";
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(email: string): Promise<string> {
  return new SignJWT({ email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyAdminToken(token: string): Promise<{ email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.role !== "admin" || typeof payload.email !== "string") {
      return null;
    }
    return { email: payload.email };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{ email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export function getAdminCookieName(): string {
  return ADMIN_COOKIE_NAME;
}

export async function signClientToken(galleryId: string, slug: string): Promise<string> {
  return new SignJWT({ galleryId, slug, role: "client" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());
}

export async function verifyClientToken(
  token: string,
  expectedSlug: string
): Promise<{ galleryId: string; slug: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      payload.role !== "client" ||
      payload.slug !== expectedSlug ||
      typeof payload.galleryId !== "string"
    ) {
      return null;
    }
    return { galleryId: payload.galleryId, slug: payload.slug };
  } catch {
    return null;
  }
}

export async function getClientSession(
  slug: string
): Promise<{ galleryId: string; slug: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(`${CLIENT_COOKIE_PREFIX}${slug}`)?.value;
  if (!token) return null;
  return verifyClientToken(token, slug);
}

export function getClientCookieName(slug: string): string {
  return `${CLIENT_COOKIE_PREFIX}${slug}`;
}
