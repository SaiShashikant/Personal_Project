import type {Metadata} from "next";
import {navItems} from "@/app/lib/AppConstants";
import {Copilot} from "@/components/systems-lab/copilot";
import {FloatingNav} from "@/components/ui/FloatingNav";

export const metadata: Metadata = {
    title: "Ask me — Sai Shashikant",
    description: "Ask about Kovaad, SEG-PACE, and this project.",
};

export default function SystemsLabPage() {
    return (
        <>
            <FloatingNav navItems={navItems} alwaysVisible/>
            <Copilot/>
        </>
    );
}
