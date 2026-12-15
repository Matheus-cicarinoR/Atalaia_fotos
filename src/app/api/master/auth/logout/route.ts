import { NextResponse } from "next/server";
import { getMasterCookieName } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(getMasterCookieName());
  return response;
}
