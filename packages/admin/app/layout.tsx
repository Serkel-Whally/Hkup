import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CelluLite Data Admin",
  description: "Secure administration workspace for CelluLite Data.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}