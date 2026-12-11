"use client";

import {motion, useReducedMotion, useScroll, useTransform} from "framer-motion";
import {useRef} from "react";

export function AboutStage() {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start 90%", "start 28%"]});
    const headingOpacity = useTransform(scrollYProgress, [0, 0.4], [0, 1]);
    const headingY = useTransform(scrollYProgress, [0, 0.5], [72, 0]);
    const rule = useTransform(scrollYProgress, [0.2, 0.55], ["0%", "100%"]);
    const bodyOpacity = useTransform(scrollYProgress, [0.28, 0.72], [0, 1]);
    const bodyY = useTransform(scrollYProgress, [0.28, 0.72], [36, 0]);
    const chipsOpacity = useTransform(scrollYProgress, [0.55, 0.9], [0, 1]);
    const chipsY = useTransform(scrollYProgress, [0.55, 0.9], [24, 0]);
    const visibility = useTransform(headingOpacity, (value) => (value < 0.04 ? "hidden" : "visible"));

    if (reduce) {
        return (
            <div className="mb-8 text-center">
                <h1 className="heading">
                    The screen, and <span className="text-purple">the system behind it</span>
                </h1>
                <p className="mx-auto mt-4 max-w-3xl text-balance text-sm text-white-200 sm:text-base md:text-lg">
                    Over the last six years I have built the part people use and the part that runs it. At Kovaad that is the Next.js app and the NestJS services behind chat, auth, and payments. At SEG-PACE it is the React dashboard for procurement, pricing, and finance, plus a little of the backend behind those screens. The same stack now runs AI systems: system prompts for each coaching turn, and Ask me, where LangGraph retrieves passages and Gemini answers from them on Google Cloud.
                </p>
            </div>
        );
    }

    return (
        <div ref={ref} className="relative mb-4 h-[62vh] md:h-[52vh]">
            <div data-nav-heading className="sticky top-24 text-center md:top-28">
                <motion.div style={{opacity: headingOpacity, y: headingY, visibility}}>
                    <h1 className="heading">
                        The screen, and <span className="accent-flow">the system behind it</span>
                    </h1>
                    <div className="mx-auto mt-5 h-[2px] w-28 overflow-hidden rounded-full bg-white/10">
                        <motion.div style={{width: rule}} className="h-full bg-[linear-gradient(90deg,#c084fc,#22d3ee,#f59e0b)]"/>
                    </div>
                </motion.div>
                <motion.p
                    style={{opacity: bodyOpacity, y: bodyY}}
                    className="mx-auto mt-4 max-w-3xl text-balance text-sm text-white-200 sm:text-base md:mt-6 md:text-lg"
                >
                    Over the last six years I have built the part people use and the part that runs it. At Kovaad that is the Next.js app and the NestJS services behind chat, auth, and payments. At SEG-PACE it is the React dashboard for procurement, pricing, and finance, plus a little of the backend behind those screens. The same stack now runs AI systems: system prompts for each coaching turn, and Ask me, where LangGraph retrieves passages and Gemini answers from them on Google Cloud.
                </motion.p>
                <motion.div style={{opacity: chipsOpacity, y: chipsY}} className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-2">
                    {["Kovaad · the app", "SEG-PACE · the screens", "Ask me · the answers"].map((label) => (
                        <span key={label} className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-blue-100 sm:text-xs">
                            {label}
                        </span>
                    ))}
                </motion.div>
            </div>
        </div>
    );
}
