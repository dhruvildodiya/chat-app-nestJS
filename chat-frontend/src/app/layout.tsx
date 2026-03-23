import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Chatter - Modern Conversations",
  description: "A premium chat application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className={`min-h-full flex flex-col font-sans relative`}>
        {/* Dynamic global background elements for premium feel */}
        <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100 via-slate-50 to-white"></div>
        <div className="fixed top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-indigo-300 opacity-20 blur-[100px] pointer-events-none"></div>
        <div className="fixed bottom-[-10%] right-[-10%] h-[40%] w-[40%] rounded-full bg-purple-300 opacity-20 blur-[100px] pointer-events-none"></div>

        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
