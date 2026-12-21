import type { Metadata } from "next";
import "@fontsource-variable/noto-sans-ethiopic";
import { LangSync } from "@/components/LangSync";
import { ModeNav } from "@/components/ModeNav";
import { ShiftSummaryBar } from "@/components/ShiftSummaryBar";
import "./globals.css";

export const metadata: Metadata = {
  // No `title` here: <LangSync /> renders a translated <title> per page.
  description: "iRedat: a mock Addis Ababa minibus taxi fare experience",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 font-sans antialiased">
        <LangSync />
        <ModeNav />
        <main className="flex-1">{children}</main>
        <div className="sticky bottom-0 z-20">
          <ShiftSummaryBar />
        </div>
      </body>
    </html>
  );
}
