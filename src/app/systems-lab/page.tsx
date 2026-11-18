import type {Metadata} from "next";
import {navItems} from "@/app/lib/AppConstants";
import {Copilot} from "@/components/systems-lab/copilot";
import {FloatingNav} from "@/components/ui/FloatingNav";

export const metadata: Metadata = {
    title: "Control Room — Sai Shashikant",
    description: "The control room for Kovaad, SEG-PACE, and this project.",
};

export default function SystemsLabPage() {
    return (
        <>
            <FloatingNav navItems={navItems} alwaysVisible/>
            <Copilot/>
        </>
    );
}
