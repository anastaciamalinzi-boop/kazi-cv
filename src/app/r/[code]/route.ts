// Partner links: /r/hamasika (and the short form /hamasika) remember the partner for 30 days,
// count the click, then open the home page.
import { NextResponse } from "next/server";
import { REF_COOKIE, REF_DAYS, isAffiliate } from "@/lib/affiliates-config";
import { countClick } from "@/lib/affiliates";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const res = NextResponse.redirect(new URL("/", req.url));
  const c = code.toLowerCase();
  if (isAffiliate(c)) {
    await countClick(c).catch(() => {});
    res.cookies.set(REF_COOKIE, c, { maxAge: REF_DAYS * 86_400, path: "/", sameSite: "lax", secure: req.url.startsWith("https") });
  }
  return res;
}
