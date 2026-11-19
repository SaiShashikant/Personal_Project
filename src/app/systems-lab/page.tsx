import type {Metadata} from "next";
import {Copilot} from "@/components/systems-lab/copilot";

export const metadata: Metadata = {
    title: "Ask me — Sai Shashikant",
    description: "Ask about Kovaad, SEG-PACE, and this project.",
};

export default function SystemsLabPage() {
    return (
        <Copilot/>
    );
}
