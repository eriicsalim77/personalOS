import type { Metadata } from "next";
import "./globals.css";
import StepHeader from "@/components/StepHeader";

export const metadata: Metadata = {
  title: "Settle In",
  description: "Find your next home through your network.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <header className="flex items-center justify-between mb-8">
            <a href="/" className="flex items-center gap-2">
              <span className="text-2xl">🏠</span>
              <span className="font-bold text-lg tracking-tight">Settle In</span>
            </a>
            <span className="text-xs text-[#6b6b6b]">San Francisco demo</span>
          </header>
          <StepHeader />
          <main className="mt-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
