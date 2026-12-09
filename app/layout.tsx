import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KaarYA — Get student work done",
  description:
    "Organisations post micro-gigs. Verified Indian students deliver design, code, content, video. Escrow + portfolio proof.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
