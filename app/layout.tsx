import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PM Dashboard · PvZ 2",
  description: "Product Manager intelligence platform for Plants vs Zombies 2",
  icons: {
    icon: "/PvZ2/pvz2-logo.jpg",
    shortcut: "/PvZ2/pvz2-logo.jpg",
    apple: "/PvZ2/pvz2-logo.jpg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
