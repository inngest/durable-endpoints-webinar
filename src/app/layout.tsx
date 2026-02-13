import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeepResearch",
  description: "AI-powered deep research tool.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
