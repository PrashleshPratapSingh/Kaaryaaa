import { Header } from "@/components/Header";
import { OnboardingForm } from "@/components/auth/OnboardingForm";

function safeNext(next?: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-4 py-10">
        <h1 className="text-3xl font-black mb-2">Complete your profile</h1>
        <p className="font-medium mb-6">
          College + at least one skill unlocks posting and applying.
        </p>
        {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
          <OnboardingForm nextPath={safeNext(sp.next)} />
        ) : (
          <div className="brutal-card p-8 text-center">
            <p className="font-bold">
              Auth not configured — add Clerk keys to <code>.env.local</code>{" "}
              and restart the dev server.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
