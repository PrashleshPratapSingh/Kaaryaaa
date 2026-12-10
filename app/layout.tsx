import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { archivoBlack, inter } from "@/lib/fonts";
import { DoodleBackground } from "@/components/DoodleBackground";

export const metadata: Metadata = {
  title: "KaarYA — Earn while you learn",
  description:
    "India's first student-only gig marketplace. Post micro-gigs, get paid in escrow, build a verifiable portfolio — design, video, code, content.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${archivoBlack.variable}`}>
      <body className="min-h-screen antialiased">
        <DoodleBackground />
        {clerkKey ? (
          <ClerkProvider
            publishableKey={clerkKey}
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            afterSignOutUrl="/"
          >
            {children}
          </ClerkProvider>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
