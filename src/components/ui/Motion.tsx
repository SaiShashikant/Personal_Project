"use client";

import {cn} from "@/app/lib/utils";
import {motion, useReducedMotion, useScroll, useSpring, useTransform} from "framer-motion";
import React, {useRef} from "react";

export function ScrollProgress() {
    const reduce = useReducedMotion();
    const {scrollYProgress} = useScroll();
    const scaleX = useSpring(scrollYProgress, {stiffness: 140, damping: 28, restDelta: 0.001});

    if (reduce) {
        return null;
    }

    return (
        <motion.div
            style={{scaleX}}
            className="pointer-events-none fixed inset-x-0 top-0 z-[6000] h-[3px] origin-left bg-[linear-gradient(90deg,#c084fc,#22d3ee,#f472b6,#a3e635,#c084fc)]"
        />
    );
}

export function ScrollAurora() {
    const reduce = useReducedMotion();
    const {scrollYProgress} = useScroll();
    const yPurple = useTransform(scrollYProgress, [0, 1], ["-8%", "55%"]);
    const yCyan = useTransform(scrollYProgress, [0, 1], ["18%", "-35%"]);
    const yPink = useTransform(scrollYProgress, [0, 1], ["70%", "10%"]);
    const xCyan = useTransform(scrollYProgress, [0, 1], ["8%", "-12%"]);
    const spinPurple = useTransform(scrollYProgress, [0, 1], [0, 28]);
    const spinCyan = useTransform(scrollYProgress, [0, 1], [12, -24]);

    if (reduce) {
        return null;
    }

    return (
        <div className="pointer-events-none fixed inset-0 z-[1] overflow-hidden">
            <motion.div style={{y: yPurple, rotate: spinPurple}} className="absolute -left-24 top-16 h-80 w-80 rounded-full bg-fuchsia-500/25 blur-3xl"/>
            <motion.div style={{y: yCyan, x: xCyan, rotate: spinCyan}} className="absolute -right-16 top-1/3 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl"/>
            <motion.div style={{y: yPink, rotate: spinPurple}} className="absolute left-1/4 h-72 w-72 rounded-full bg-lime-300/10 blur-3xl"/>
        </div>
    );
}

export function Reveal({
    children,
    className,
    distance = 72,
    from = "up",
}: {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    distance?: number;
    from?: "up" | "left" | "right";
}) {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start 95%", "start 45%"]});
    const x = useTransform(scrollYProgress, [0, 1], [from === "left" ? -distance : from === "right" ? distance : 0, 0]);
    const y = useTransform(scrollYProgress, [0, 1], [from === "up" ? distance : 36, 0]);
    const opacity = useTransform(scrollYProgress, [0, 1], [0, 1]);
    const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
    const visibility = useTransform(opacity, (value) => (value < 0.04 ? "hidden" : "visible"));

    if (reduce) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div ref={ref} className={className} style={{x, y, opacity, scale, visibility}}>
            {children}
        </motion.div>
    );
}

export function SectionScroll({
    children,
    className,
    stageClassName,
}: {
    children: React.ReactNode;
    className?: string;
    stageClassName?: string;
}) {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start 90%", "start 28%"]});
    const opacity = useTransform(scrollYProgress, [0, 0.65], [0, 1]);
    const y = useTransform(scrollYProgress, [0, 1], [72, 0]);
    const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
    const rule = useTransform(scrollYProgress, [0.15, 0.8], [0, 1]);
    const visibility = useTransform(opacity, (value) => (value < 0.04 ? "hidden" : "visible"));

    if (reduce) {
        return <div className={cn("text-center", className)}>{children}</div>;
    }

    return (
        <div ref={ref} className={cn("relative mb-2 h-[52vh] md:h-[46vh]", stageClassName)}>
            <motion.div data-nav-heading style={{opacity, y, scale, visibility}} className={cn("sticky top-24 text-center md:top-28", className)}>
                {children}
                <motion.div
                    style={{scaleX: rule}}
                    className="mx-auto mt-5 h-[2px] w-28 origin-left rounded-full bg-[linear-gradient(90deg,#c084fc,#22d3ee,#f59e0b)]"
                />
            </motion.div>
        </div>
    );
}

export function Parallax({
    children,
    className,
    amount = 90,
}: {
    children: React.ReactNode;
    className?: string;
    amount?: number;
}) {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start start", "end start"]});
    const y = useTransform(scrollYProgress, [0, 1], [0, amount]);

    if (reduce) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div ref={ref} className={className} style={{y}}>
            {children}
        </motion.div>
    );
}

export function AnimatedHeading({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
}) {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLHeadingElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start 95%", "start 55%"]});
    const y = useTransform(scrollYProgress, [0, 1], [48, 0]);
    const opacity = useTransform(scrollYProgress, [0, 1], [0.2, 1]);
    const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);

    if (reduce) {
        return <h1 className={cn("heading", className)}>{children}</h1>;
    }

    return (
        <motion.h1 ref={ref} className={cn("heading", className)} style={{y, opacity, scale}}>
            {children}
        </motion.h1>
    );
}
