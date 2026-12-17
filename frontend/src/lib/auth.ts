import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const ADMIN_COOKIE_NAME = "studio_admin_token";
const MASTER_COOKIE_NAME = "atalaia_master_token";
const CLIENT_COOKIE_PREFIX = "studio_client_";

export type TenantRole = "TENANT_ADMIN" | "PHOTOGRAPHER" | "ASSISTANT";

export interface TenantSession {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  email: string;
  name: string;
  role: TenantRole;
  impersonatedByMaster?: boolean;
}

export interface MasterSession {
  email: string;
  role: "SUPER_ADMIN";
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "dev-secret-change-in-production-min-32";
  return new TextEncoder().encode(secret);
}

// --- SUPER ADMIN (MASTER) ---
export async function signMasterToken(email: string): Promise<string> {
  return new SignJWT({ email, role: "SUPER_ADMIN" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyMasterToken(token: string): Promise<MasterSession | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.role !== "SUPER_ADMIN" || typeof payload.email !== "string") {
      return null;
    }
    return { email: payload.email, role: "SUPER_ADMIN" };
  } catch {
    return null;
  }
}

export async function getMasterSession(): Promise<MasterSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(MASTER_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyMasterToken(token);
}

export function getMasterCookieName(): string {
  return MASTER_COOKIE_NAME;
}

// --- TENANT USER / ADMIN ---
export async function signAdminToken(session: TenantSession): Promise<string> {
  return new SignJWT({
    userId: session.userId,
    tenantId: session.tenantId,
    tenantSlug: session.tenantSlug,
    email: session.email,
    name: session.name,
    role: session.role,
    impersonatedByMaster: Boolean(session.impersonatedByMaster),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyAdminToken(token: string): Promise<TenantSession | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.tenantId !== "string" ||
      typeof payload.tenantSlug !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      tenantId: payload.tenantId,
      tenantSlug: payload.tenantSlug,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : payload.email,
      role: payload.role as TenantRole,
      impersonatedByMaster: Boolean(payload.impersonatedByMaster),
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<TenantSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export function getAdminCookieName(): string {
  return ADMIN_COOKIE_NAME;
}

// --- CLIENT GALLERY ---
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
