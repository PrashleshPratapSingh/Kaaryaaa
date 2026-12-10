import { auth } from "@clerk/nextjs/server";
import { Header } from "@/components/Header";
import { PostGigForm } from "@/components/post/PostGigForm";

// Canonical post form (docs/07 §6.1): guest-fillable, draft in localStorage,
// Clerk signup at Publish, profile gate handled via /onboarding redirect.
export default async function PostGigPage() {
  const clerkEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  let authed = false;
  if (clerkEnabled) {
    try {
      const { userId } = await auth();
      authed = !!userId;
    } catch {
      authed = false;
    }
  }

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-3xl px-4 pt-8 pb-12">
        <h1 className="text-4xl font-black">Post a gig</h1>
        <p className="mt-1 font-medium">
          Fill it in first — your draft saves in this browser. You&apos;ll
          create your account at publish, then complete your profile once.
        </p>
        <PostGigForm authed={authed} clerkEnabled={clerkEnabled} />
      </main>
    </>
  );
}
