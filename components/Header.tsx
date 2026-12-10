import Link from "next/link";
import { AuthButton } from "@/components/auth/AuthButton";

export function Header() {
  const hasClerkKey = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return (
    <header className="border-b-4 border-black bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl border-3 border-black bg-[#FFE500] text-2xl font-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            K
          </span>
          <span className="text-2xl font-black tracking-tight">KaarYA</span>
          <span className="rounded-full border-2 border-black bg-black px-2 py-0.5 text-[11px] font-bold uppercase text-white">
            Orgs
          </span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link
            href="/gigs"
            className="hidden rounded-xl px-4 py-2 font-bold hover:underline sm:block"
          >
            Browse
          </Link>
          <Link
            href="/dashboard/posted"
            className="hidden rounded-xl px-4 py-2 font-bold hover:underline sm:block"
          >
            Dashboard
          </Link>
          {hasClerkKey ? (
            <AuthButton />
          ) : (
            <Link
              href="/sign-in"
              className="brutal-btn rounded-xl bg-white px-4 py-2 font-bold"
            >
              Sign in
            </Link>
          )}
          <Link
            href="/post-gig"
            className="brutal-btn rounded-xl bg-black px-4 py-2 font-bold text-white"
          >
            + Post gig
          </Link>
        </nav>
      </div>
    </header>
  );
}
