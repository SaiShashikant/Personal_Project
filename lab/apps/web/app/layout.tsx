import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "sai-ai-systems-lab",
  description: "Copilot badges and architecture focus for the systems lab",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
