// Partner links: /r/hamasika (and the short form /hamasika) tag the visitor as the partner's,
// count the click, then open the home page. The tag is cleared if the visitor later opens the site another way.
import { NextResponse } from "next/server";
import { REF_COOKIE, REF_DAYS, isAffiliate } from "@/lib/affiliates-config";
import { countClick } from "@/lib/affiliates";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const c = code.toLowerCase();
  const res = NextResponse.redirect(new URL(isAffiliate(c) ? `/?ref=${c}` : "/", req.url));
  if (isAffiliate(c)) {
    await countClick(c).catch(() => {});
    res.cookies.set(REF_COOKIE, c, { maxAge: REF_DAYS * 86_400, path: "/", sameSite: "lax", secure: req.url.startsWith("https") });
  }
  return res;
}
