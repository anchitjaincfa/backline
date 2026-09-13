import { NextRequest, NextResponse } from "next/server";
import { DEMO_SESSION_COOKIE, verifySessionCookie } from "@/lib/session/cookie";
import { bootstrapDemoSession } from "@/lib/session/current-org";
import type { Vertical } from "@/lib/types";

/**
 * Bootstraps an isolated demo-session organization before any /demo/* page renders. Server
 * Components can only READ cookies; only middleware/route-handlers/server-actions can SET
 * them, which is why this bootstrap step lives here rather than in a layout.
 */
export const config = { matcher: ["/demo/:path*"] };

const VALID_VERTICALS: Vertical[] = ["hvac", "dental", "auto_repair", "plumbing"];

export async function middleware(request: NextRequest) {
  const existing = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
  if (await verifySessionCookie(existing)) {
    return NextResponse.next();
  }

  const verticalParam = request.nextUrl.searchParams.get("vertical");
  const vertical = (VALID_VERTICALS.includes(verticalParam as Vertical) ? verticalParam : "hvac") as Vertical;

  try {
    const { cookieValue } = await bootstrapDemoSession(vertical);
    const response = NextResponse.next();
    response.cookies.set(DEMO_SESSION_COOKIE, cookieValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 2,
    });
    return response;
  } catch (err) {
    console.error("[middleware] failed to bootstrap demo session", err);
    return NextResponse.next();
  }
}
