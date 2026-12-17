import type { Request, Response, NextFunction } from "express";
import {
  getAdminSessionFromReq,
  getMasterSessionFromReq,
  type TenantSession,
  type MasterSession,
} from "../lib/auth";

declare global {
  namespace Express {
    interface Request {
      tenantSession?: TenantSession;
      masterSession?: MasterSession;
    }
  }
}

export async function requireTenantAuth(req: Request, res: Response, next: NextFunction) {
  const session = await getAdminSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: "Não autorizado" });
    return;
  }
  req.tenantSession = session;
  next();
}

export async function requireMasterAuth(req: Request, res: Response, next: NextFunction) {
  const session = await getMasterSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: "Acesso restrito ao Super Admin" });
    return;
  }
  req.masterSession = session;
  next();
}
