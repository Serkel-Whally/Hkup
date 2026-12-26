import type { Metadata } from "next";
import "./globals.css";
import { GlobalToaster } from "./components/global-toaster";
import { Providers } from "./providers";
import { RouteGuard } from "./components/route-guard";
import { themeInitScript } from "./lib/theme";

export const metadata: Metadata = {
  title: "CelluLite Data",
  description: "Explore Ghanaian mobile data bundles, place orders securely, and track your purchases with CelluLite Data.",
  icons: {
    icon: "/cellulite.png"
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <Providers>
          <RouteGuard>{children}</RouteGuard>
          <GlobalToaster />
        </Providers>
      </body>
    </html>
  );
}
