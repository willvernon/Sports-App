import type { Metadata, Viewport } from "next";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { TabBar } from "@/components/TabBar";
import { readPreferences } from "@/lib/prefs.server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sports",
  description: "Every game, line, stat and clip you follow — in one feed.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Sports" },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  width: "device-width",
  initialScale: 1,
  // Allow zoom — pinning it at 1 is an accessibility failure.
  maximumScale: 5,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const prefs = await readPreferences();

  return (
    <html lang="en">
      <body className="min-h-dvh bg-[var(--color-ink)]">
        <PreferencesProvider initial={prefs}>
          <div
            className="mx-auto max-w-2xl"
            style={{ paddingBottom: "calc(var(--tabbar-h) + env(safe-area-inset-bottom, 0px))" }}
          >
            {children}
          </div>
          <TabBar />
        </PreferencesProvider>
      </body>
    </html>
  );
}
