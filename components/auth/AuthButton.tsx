"use client";

import { useUser, UserButton } from "@clerk/nextjs";
import Link from "next/link";

export function AuthButton() {
  const { isLoaded, user } = useUser();
  if (!isLoaded) return <span className="text-sm font-bold">…</span>;
  if (user) {
    return (
      <>
        <Link
          href="/profile"
          className="brutal-btn rounded-full bg-white px-4 py-2 text-sm font-bold sm:text-base"
        >
          My profile
        </Link>
        <UserButton />
      </>
    );
  }
  return (
    <Link
      href="/sign-in"
      className="brutal-btn rounded-full bg-white px-4 py-2 font-bold"
    >
      Sign in
    </Link>
  );
}
