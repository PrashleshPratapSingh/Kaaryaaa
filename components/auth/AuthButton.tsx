"use client";

import { useUser, UserButton } from "@clerk/nextjs";
import Link from "next/link";

export function AuthButton() {
  const { isLoaded, user } = useUser();
  if (!isLoaded) return <span className="text-sm font-bold">…</span>;
  if (user) return <UserButton />;
  return (
    <Link
      href="/sign-in"
      className="brutal-btn rounded-xl bg-white px-4 py-2 font-bold"
    >
      Sign in
    </Link>
  );
}
