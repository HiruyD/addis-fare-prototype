import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Addis Fare Prototype",
  description: "A mock Addis Ababa minibus taxi fare experience",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
