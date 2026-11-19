"use client";

import {MagicButton} from "@/components/ui/MagicButton";
import {motion, useReducedMotion, useScroll, useTransform, type MotionValue} from "framer-motion";
import {useRef} from "react";
import {FaLocationArrow} from "react-icons/fa";

const scenes = [
    {
        kicker: "01",
        title: "The screen",
        accent: "people open",
        line: "Someone taps it, reads it, and comes back.",
        wash: "rgba(192,132,252,0.9)",
        start: 0.24,
        peak: 0.34,
        end: 0.44,
    },
    {
        kicker: "02",
        title: "The service",
        accent: "keeps it running",
        line: "Chat, auth, and payments, and the services behind them.",
        wash: "rgba(34,211,238,0.9)",
        start: 0.5,
        peak: 0.6,
        end: 0.7,
    },
    {
        kicker: "03",
        title: "The system",
        accent: "can answer",
        line: "Search, tools, and a chat that answers from the work itself.",
        wash: "rgba(245,158,11,0.9)",
        start: 0.76,
        peak: 0.88,
        end: 1,
    },
];

function Scene({
    progress,
    scene,
    hold,
}: {
    progress: MotionValue<number>;
    scene: (typeof scenes)[number];
    hold?: boolean;
}) {
    const {start, peak, end} = scene;
    const opacity = useTransform(progress, [start, peak, end], [0, 1, hold ? 1 : 0]);
    const numberY = useTransform(progress, [start, peak], [80, 0]);
    const numberScale = useTransform(progress, [start, peak], [0.72, 1]);
    const rule = useTransform(progress, [start + 0.03, peak], ["0%", "100%"]);
    const textOpacity = useTransform(progress, [start + 0.045, peak, end], [0, 1, hold ? 1 : 0]);
    const textY = useTransform(progress, [start + 0.045, peak], [28, 0]);
    const visibility = useTransform(opacity, (value) => (value < 0.04 ? "hidden" : "visible"));
    return (
        <motion.div style={{opacity, visibility}} className="absolute inset-0">
            <div className="flex h-full w-full items-center justify-center px-5 sm:px-10">
                <div className="relative w-full max-w-5xl">
                    <motion.p
                        aria-hidden
                        style={{y: numberY, scale: numberScale, color: scene.wash}}
                        className="pointer-events-none select-none text-[28vw] font-semibold leading-none tracking-tighter sm:text-[16rem]"
                    >
                        {scene.kicker}
                    </motion.p>
                    <motion.div style={{opacity: textOpacity, y: textY}} className="-mt-10 sm:-mt-24">
                        <p className="text-[11px] uppercase tracking-[0.28em] text-blue-100 sm:text-sm">{scene.kicker} / 03</p>
                        <h2 className="mt-3 text-balance text-5xl font-semibold tracking-tight text-white sm:text-7xl">{scene.title}</h2>
                        <div className="mt-5 h-[2px] w-40 overflow-hidden rounded-full bg-white/10">
                            <motion.div style={{width: rule, background: scene.wash}} className="h-full"/>
                        </div>
                        <p className="mt-5 max-w-xl text-balance text-lg text-white sm:text-2xl">
                            The part that <span className="accent-flow">{scene.accent}</span>.
                        </p>
                        <p className="mt-3 max-w-xl text-balance text-sm text-white-200 sm:text-lg">{scene.line}</p>
                    </motion.div>
                </div>
            </div>
        </motion.div>
    );
}

function Beat({progress, start, peak}: {progress: MotionValue<number>; start: number; peak: number}) {
    const scaleX = useTransform(progress, [start, peak], [0.2, 1]);
    const opacity = useTransform(progress, [Math.max(0, start - 0.04), peak], [0.25, 1]);
    return <motion.span style={{scaleX, opacity}} className="h-[3px] w-10 origin-left rounded-full bg-[linear-gradient(90deg,#c084fc,#22d3ee,#f59e0b)]"/>;
}

export function CinematicHero() {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start start", "end end"]});
    const introOpacity = useTransform(scrollYProgress, [0, 0.12, 0.18], [1, 1, 0]);
    const introY = useTransform(scrollYProgress, [0, 0.18], [0, -24]);
    const lineTwoY = useTransform(scrollYProgress, [0, 0.18], [18, -8]);
    const introVisibility = useTransform(introOpacity, (value) => (value < 0.04 ? "hidden" : "visible"));
    const glow = useTransform(
        scrollYProgress,
        [0, 0.34, 0.56, 0.8],
        ["rgba(203,172,249,0.55)", "rgba(56,189,248,0.55)", "rgba(245,158,11,0.5)", "rgba(167,139,250,0.55)"],
    );
    const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

    if (reduce) {
        return (
            <section id="home" className="flex min-h-[100dvh] flex-col items-center justify-center px-5 pt-24 text-center">
                <p className="text-xs uppercase tracking-[0.2em] text-blue-100">Senior full-stack and AI engineer</p>
                <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold text-white sm:text-6xl">
                    I build what you see, and what makes it work
                </h1>
                <a href="#about" className="mt-8">
                    <MagicButton title="Show my work" icon={<FaLocationArrow/>} position="right"/>
                </a>
            </section>
        );
    }

    return (
        <section id="home" ref={ref} className="relative h-[340vh] md:h-[420vh]">
            <div className="sticky top-0 h-[100dvh] overflow-hidden">
                <motion.div
                    style={{background: glow}}
                    className="pointer-events-none absolute left-1/2 top-[42%] h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
                />
                <motion.div
                    style={{opacity: introOpacity, y: introY, visibility: introVisibility}}
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center sm:px-8"
                >
                    <p className="text-[11px] uppercase tracking-[0.22em] text-blue-100 sm:text-xs">
                        Senior full-stack and AI engineer
                    </p>
                    <h1 className="mt-5 w-full text-balance text-[11vw] font-semibold leading-[0.92] tracking-tight text-white sm:text-7xl lg:text-[7.5rem]">
                        I build what you see,
                        <motion.span style={{y: lineTwoY}} className="mt-2 block accent-flow">
                            and what makes it work
                        </motion.span>
                    </h1>
                    <a href="#about" className="mt-8">
                        <MagicButton title="Show my work" icon={<FaLocationArrow/>} position="right"/>
                    </a>
                </motion.div>
                {scenes.map((scene, index) => (
                    <Scene
                        key={scene.title}
                        progress={scrollYProgress}
                        scene={scene}
                        hold={index === scenes.length - 1}
                    />
                ))}
                <div className="absolute inset-x-0 bottom-6 z-20 flex flex-col items-center gap-3">
                    <div className="flex items-center gap-2">
                        {scenes.map((scene) => (
                            <Beat key={scene.title} progress={scrollYProgress} start={scene.start} peak={scene.peak}/>
                        ))}
                    </div>
                    <div className="h-[2px] w-40 overflow-hidden rounded-full bg-white/15">
                        <motion.div style={{width: bar}} className="h-full bg-[linear-gradient(90deg,#c084fc,#22d3ee,#f59e0b)]"/>
                    </div>
                </div>
            </div>
        </section>
    );
}
