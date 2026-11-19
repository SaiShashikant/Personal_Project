import type {Metadata} from "next";
import {Inter} from "next/font/google";
import {Analytics} from "@vercel/analytics/next";
import "./globals.css";
import {navItems} from "@/app/lib/AppConstants";
import {ThemeProvider} from "@/app/provider";
import {FloatingNav} from "@/components/ui/FloatingNav";
import {ScrollAurora, ScrollProgress} from "@/components/ui/Motion";
import React from "react";

const inter = Inter({subsets: ["latin"]});

export const metadata: Metadata = {
    title: "Sai's Portfolio",
    description: "Modern & Minimalist JS Mastery Portfolio",
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="scroll-smooth" suppressHydrationWarning>
        <body className={inter.className}><ScrollAurora/><ScrollProgress/><ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
        >
            <FloatingNav navItems={navItems}/>
            {children}
        </ThemeProvider>
        <Analytics/>
        </body>
        </html>
    );
}
