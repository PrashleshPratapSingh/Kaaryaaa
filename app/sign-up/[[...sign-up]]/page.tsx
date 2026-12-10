import { SignUp } from "@clerk/nextjs";

function safeNext(next?: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 py-16">
        <div className="brutal-card p-8 max-w-md text-center">
          <h1 className="text-2xl font-black mb-2">Sign-up not configured</h1>
          <p className="font-medium">
            Add Clerk keys to <code>.env.local</code> and restart the dev
            server.
          </p>
        </div>
      </main>
    );
  }
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16">
      <SignUp fallbackRedirectUrl={safeNext(sp.next)} />
    </main>
  );
}
