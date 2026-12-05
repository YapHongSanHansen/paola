import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaoLa — Run, Capture Territory & Community Wellbeing",
  description:
    "Strava-inspired social running app with live territory capture battles, local merchant perks, and non-diagnostic community wellbeing navigation for iPhone 16 Pro Max.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#F5F7FA",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#EEF2F6] text-slate-900 font-sans selection:bg-[#FC4C02]/25 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
