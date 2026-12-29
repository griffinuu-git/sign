import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const spaceGrotesk = localFont({
  src: [
    { path: "./fonts/SpaceGrotesk-Regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/SpaceGrotesk-Medium.otf", weight: "500", style: "normal" },
    { path: "./fonts/SpaceGrotesk-SemiBold.otf", weight: "600", style: "normal" },
    { path: "./fonts/SpaceGrotesk-Bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ASTRA 2K26 · Staff Invitation & Signature Kiosk",
  description:
    "Staff invitation and signature kiosk for ASTRA 2K26, AI Department, Aditya Degree College, Gajuwaka.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={spaceGrotesk.variable}>
      <body>{children}</body>
    </html>
  );
}
