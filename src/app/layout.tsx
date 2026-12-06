import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NEO Tracker — Today's NEOs",
  description:
    "An interactive 3D Scene of Today's near-Earth objects passing Earth, driven by NASA data.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.className} bg-[#050814] text-slate-100 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
