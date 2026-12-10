import Link from "next/link";
import { AuthButton } from "@/components/auth/AuthButton";

export function Header() {
  const hasClerkKey = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return (
    <header className="px-4 pt-4 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border-[3px] border-black bg-white px-4 py-2 shadow-[4px_4px_0_0_#000]">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl border-3 border-black bg-kaarya-yellow text-2xl font-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            K
          </span>
          <span className="text-2xl font-black tracking-tight">KaarYA</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/gigs"
            className="hidden rounded-full px-4 py-2 font-bold transition-colors hover:bg-kaarya-yellow sm:block"
          >
            Browse
          </Link>
          <Link
            href="/dashboard/posted"
            className="hidden rounded-full px-4 py-2 font-bold transition-colors hover:bg-kaarya-yellow sm:block"
          >
            Dashboard
          </Link>
          {hasClerkKey ? (
            <AuthButton />
          ) : (
            <Link
              href="/sign-in"
              className="brutal-btn rounded-full bg-white px-4 py-2 font-bold"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
