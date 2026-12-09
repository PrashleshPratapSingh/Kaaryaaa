import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublic = createRouteMatcher([
  "/",
  "/gigs(.*)",
  "/talent(.*)",
  "/browse(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/orders/webhook",
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublic(req)) await auth().protect();
});

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
