import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mecase · Phone Case Studio",
  description: "Make a custom phone case with your artwork and preview it in 3D.",
  applicationName: "Mecase",
  openGraph: {
    type: "website",
    siteName: "Mecase",
    title: "Mecase · Phone Case Studio",
    description: "Create, preview, and export custom phone case designs.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
