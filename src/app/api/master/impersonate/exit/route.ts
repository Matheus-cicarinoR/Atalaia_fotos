import { NextResponse } from "next/server";
import { getAdminCookieName, getMasterSession } from "@/lib/auth";

export async function POST() {
  const master = await getMasterSession();
  const response = NextResponse.json({
    ok: true,
    redirectTo: master ? "/master/tenants" : "/master/login",
  });
  response.cookies.delete(getAdminCookieName());
  return response;
}
