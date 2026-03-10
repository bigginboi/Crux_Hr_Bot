import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "HireAI — Virtual HR Agent",
  description:
    "AI-powered interviewer bot that automates resume screening, JD matching, and first-round voice interviews for modern hiring teams.",
  keywords: [
    "AI interviewer",
    "HR automation",
    "resume screening",
    "voice interview",
    "hiring platform",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>{children}</body>
    </html>
  );
}
