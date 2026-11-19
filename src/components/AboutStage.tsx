"use client";

import {motion, useReducedMotion, useScroll, useTransform} from "framer-motion";
import {useRef} from "react";

export function AboutStage() {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start 90%", "start 28%"]});
    const opacity = useTransform(scrollYProgress, [0, 0.65], [0, 1]);
    const y = useTransform(scrollYProgress, [0, 1], [72, 0]);
    const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
    const visibility = useTransform(opacity, (value) => (value < 0.04 ? "hidden" : "visible"));

    if (reduce) {
        return (
            <div className="mb-8 text-center">
                <h1 className="heading">
                    The screen, and <span className="text-purple">the system behind it</span>
                </h1>
                <p className="mx-auto mt-4 max-w-3xl text-balance text-sm text-white-200 sm:text-base md:text-lg">
                    Over the last six years I have built the part people use and the part that runs it. At Kovaad that is the Next.js app and the NestJS services behind chat, auth, and payments. At SEG-PACE it is the React dashboard for procurement, pricing, and finance, plus a little of the backend behind those screens. The same stack now runs AI systems: a LangGraph that can use tools, search that mixes meaning and keywords, and deploys on Google Cloud.
                </p>
            </div>
        );
    }

    return (
        <div ref={ref} className="relative mb-4 h-[62vh] md:h-[52vh]">
            <motion.div style={{opacity, y, scale, visibility}} className="sticky top-24 text-center md:top-28">
                <h1 className="heading">
                    The screen, and <span className="accent-flow">the system behind it</span>
                </h1>
                <p className="mx-auto mt-4 max-w-3xl text-balance text-sm text-white-200 sm:text-base md:mt-6 md:text-lg">
                    Over the last six years I have built the part people use and the part that runs it. At Kovaad that is the Next.js app and the NestJS services behind chat, auth, and payments. At SEG-PACE it is the React dashboard for procurement, pricing, and finance, plus a little of the backend behind those screens. The same stack now runs AI systems: a LangGraph that can use tools, search that mixes meaning and keywords, and deploys on Google Cloud.
                </p>
            </motion.div>
        </div>
    );
}
