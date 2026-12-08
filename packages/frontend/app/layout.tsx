import type { Metadata } from "next";
import "./globals.css";
import { GlobalToaster } from "./components/global-toaster";
import { Providers } from "./providers";
import { RouteGuard } from "./components/route-guard";

export const metadata: Metadata = {
  title: "CelluLite Data",
  description: "Explore Ghanaian mobile data bundles, place orders securely, and track your purchases with CelluLite Data.",
  icons: {
    icon: "/cellulite_logo_icon.svg"
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="antialiased">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <Providers><RouteGuard>{children}</RouteGuard></Providers>
        <GlobalToaster />
      </body>
    </html>
  );
}
