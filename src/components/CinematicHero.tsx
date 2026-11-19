"use client";

import {MagicButton} from "@/components/ui/MagicButton";
import {motion, useReducedMotion, useScroll, useTransform, type MotionValue} from "framer-motion";
import {useRef, type ReactNode} from "react";
import {FaLocationArrow} from "react-icons/fa";

const scenes = [
    {
        kicker: "The screen",
        title: "Kovaad",
        line: "The app people open, and the services behind chat, auth, and payments.",
        image: "/kovaad-laptop.jpg",
        fit: "cover" as const,
        panel: "bg-[#101428]",
        start: 0.24,
        peak: 0.34,
        end: 0.44,
    },
    {
        kicker: "The dashboard",
        title: "SEG-PACE",
        line: "Procurement, pricing, and finance screens, plus a little of the backend.",
        image: "/seg-pace.svg",
        fit: "contain" as const,
        panel: "bg-white",
        start: 0.5,
        peak: 0.6,
        end: 0.7,
    },
    {
        kicker: "The system",
        title: "Control Room",
        line: "A chat that can search, use tools, and answer from the work itself.",
        image: "/systems-lab.svg",
        fit: "cover" as const,
        panel: "bg-[#101428]",
        start: 0.76,
        peak: 0.88,
        end: 1,
    },
];

function Scene({
    progress,
    start,
    peak,
    end,
    hold,
    children,
}: {
    progress: MotionValue<number>;
    start: number;
    peak: number;
    end: number;
    hold?: boolean;
    children: ReactNode;
}) {
    const opacity = useTransform(progress, [start, peak, end], [0, 1, hold ? 1 : 0]);
    const y = useTransform(progress, [start, peak], [40, 0]);
    const visibility = useTransform(opacity, (value) => (value < 0.04 ? "hidden" : "visible"));
    return (
        <motion.div style={{opacity, y, visibility}} className="absolute inset-0">
            {children}
        </motion.div>
    );
}

export function CinematicHero() {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start start", "end end"]});
    const introOpacity = useTransform(scrollYProgress, [0, 0.12, 0.18], [1, 1, 0]);
    const introY = useTransform(scrollYProgress, [0, 0.18], [0, -24]);
    const introVisibility = useTransform(introOpacity, (value) => (value < 0.04 ? "hidden" : "visible"));
    const glow = useTransform(
        scrollYProgress,
        [0, 0.34, 0.56, 0.8],
        ["rgba(203,172,249,0.55)", "rgba(56,189,248,0.55)", "rgba(245,158,11,0.5)", "rgba(167,139,250,0.55)"],
    );
    const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

    if (reduce) {
        return (
            <section className="flex min-h-[100dvh] flex-col items-center justify-center px-5 pt-24 text-center">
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
        <section ref={ref} className="relative h-[340vh] md:h-[420vh]">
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
                        I build what you see, and what makes it work
                    </h1>
                    <a href="#about" className="mt-8">
                        <MagicButton title="Show my work" icon={<FaLocationArrow/>} position="right"/>
                    </a>
                </motion.div>
                {scenes.map((scene, index) => (
                    <Scene
                        key={scene.title}
                        progress={scrollYProgress}
                        start={scene.start}
                        peak={scene.peak}
                        end={scene.end}
                        hold={index === scenes.length - 1}
                    >
                        <div className="flex h-full w-full items-center justify-center px-4 sm:px-8">
                            <div className="flex w-full max-w-5xl flex-col items-center">
                                <div className={`h-[32vh] w-full overflow-hidden rounded-[1.75rem] shadow-[0_30px_80px_-36px_rgba(0,0,0,0.85)] sm:h-[40vh] ${scene.panel}`}>
                                    <img
                                        src={scene.image}
                                        alt={scene.title}
                                        className={scene.fit === "contain" ? "h-full w-full object-contain p-8 sm:p-12" : "h-full w-full object-cover"}
                                    />
                                </div>
                                <p className="mt-6 text-[11px] uppercase tracking-[0.28em] text-white/70 sm:text-sm">{scene.kicker}</p>
                                <h2 className="mt-2 text-balance text-4xl font-semibold tracking-tight text-white sm:text-6xl">{scene.title}</h2>
                                <p className="mt-3 max-w-2xl text-balance text-sm text-white-200 sm:text-lg">{scene.line}</p>
                            </div>
                        </div>
                    </Scene>
                ))}
                <div className="absolute inset-x-0 bottom-6 z-20 mx-auto h-[2px] w-40 overflow-hidden rounded-full bg-white/15">
                    <motion.div style={{width: bar}} className="h-full bg-[linear-gradient(90deg,#c084fc,#22d3ee,#f59e0b)]"/>
                </div>
            </div>
        </section>
    );
}
