import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublic = createRouteMatcher([
  "/",
  "/gigs(.*)",
  "/talent(.*)",
  "/browse(.*)",
  "/post-gig",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/gigs(.*)",
  "/api/cron(.*)",
  "/api/orders/webhook",
]);

// Without Clerk keys (fresh clone / pre-setup dev) clerkMiddleware throws on
// every request. Fall back to pass-through until NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
// + CLERK_SECRET_KEY are set in .env.local, then restart the dev server.
const hasClerkKeys = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
);

export default hasClerkKeys
  ? clerkMiddleware(async (auth, req) => {
      if (!isPublic(req)) await auth.protect();
    })
  : () => NextResponse.next();

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
