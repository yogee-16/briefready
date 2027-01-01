import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BriefReady — Evidence-Grounded Project Brief Reviewer & Scope Linter",
  description:
    "Turn messy client messages into citation-verified project briefs, confirmed-only deliverables checklists, and prioritized client follow-up questions — without silently inventing assumptions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-950">
        {children}
      </body>
    </html>
  );
}
