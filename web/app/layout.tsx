import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import { InstallPromptBanner } from "@/components/install-prompt";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  applicationName: "Capsule Letter",
  title: {
    default: "Capsule Letter",
    template: "%s | Capsule Letter",
  },
  description:
    "Write a letter to your future self and lock it until the day it is meant to be opened.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Capsule Letter",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#c2410c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={spaceGrotesk.variable}>
      <body className="min-h-screen font-sans antialiased">
        {children}
        <PwaRegister />
        <InstallPromptBanner />
      </body>
    </html>
  );
}
