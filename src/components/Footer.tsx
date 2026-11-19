"use client";

import Link from "next/link";
import {MagicButton} from "@/components/ui/MagicButton";
import {socialMedia} from "@/app/lib/AppConstants";
import {motion, useReducedMotion, useScroll, useTransform} from "framer-motion";
import {useRef} from "react";
import {FaLocationArrow} from "react-icons/fa";
import {HiOutlineChip, HiOutlineDocumentText} from "react-icons/hi";

export const Footer = () => {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLElement>(null);
    const {scrollYProgress} = useScroll({target: ref, offset: ["start 95%", "start 55%"]});
    const headingOpacity = useTransform(scrollYProgress, [0, 0.4], [0, 1]);
    const headingY = useTransform(scrollYProgress, [0, 0.45], [56, 0]);
    const bodyOpacity = useTransform(scrollYProgress, [0.28, 0.7], [0, 1]);
    const bodyY = useTransform(scrollYProgress, [0.28, 0.75], [40, 0]);
    const rowOpacity = useTransform(scrollYProgress, [0.5, 1], [0, 1]);
    const rowY = useTransform(scrollYProgress, [0.5, 1], [28, 0]);
    const glow = useTransform(scrollYProgress, [0, 1], [0.15, 0.85]);
    const line = useTransform(scrollYProgress, [0.35, 1], ["0%", "100%"]);

    return (
        <footer ref={ref} className="relative w-full pb-10" id="contact">
            <motion.div
                style={{opacity: reduce ? 0.4 : glow}}
                className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.28),rgba(192,132,252,0.18),transparent_70%)]"
            />
            <div className="relative flex flex-col items-center">
                <motion.h1
                    data-nav-heading
                    style={reduce ? undefined : {opacity: headingOpacity, y: headingY}}
                    className="heading lg:max-w-[45vw]"
                >
                    Ready to take
                    <span className="accent-flow"> your </span>
                    digital presence to the next level?
                </motion.h1>
                <motion.div
                    style={reduce ? undefined : {opacity: bodyOpacity, y: bodyY}}
                    className="flex flex-col items-center"
                >
                    <div className="my-6 h-[2px] w-48 overflow-hidden rounded-full bg-white/10">
                        <motion.div style={{width: reduce ? "100%" : line}} className="h-full bg-[linear-gradient(90deg,#c084fc,#22d3ee,#f59e0b)]"/>
                    </div>
                    <p className="text-white-200 my-5 text-center">Email me about a product, an API, or an AI system.</p>
                    <a href="mailto:saishashikant4@gmail.com">
                        <MagicButton title="Let's get in touch" icon={<FaLocationArrow/>} position="right"/>
                    </a>
                </motion.div>
            </div>
            <motion.div
                style={reduce ? undefined : {opacity: rowOpacity, y: rowY}}
                className="flex mt-16 md:flex-row flex-col justify-between items-center gap-5"
            >
                <p className="md:text-base text-sm md:font-normal font-light"> Copyright © 2026</p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                    <Link href="/resume">
                        <MagicButton
                            title="Resume"
                            icon={<HiOutlineDocumentText/>}
                            position="left"
                            className="!mt-0 !h-10 !w-auto"
                        />
                    </Link>
                    <Link href="/systems-lab">
                        <MagicButton
                            title="Ask me"
                            icon={<HiOutlineChip/>}
                            position="left"
                            className="!mt-0 !h-10 !w-auto"
                        />
                    </Link>
                </div>
                <div className="flex items-center md:gap-3 md:mt-0 mt-5 gap-6">
                    {socialMedia.map((profile, index) => (
                        <motion.a
                            target="_blank"
                            href={profile.link}
                            rel="noopener noreferrer"
                            key={profile.id}
                            style={reduce ? undefined : {opacity: rowOpacity, y: rowY}}
                            transition={{delay: index * 0.08}}
                            whileHover={reduce ? undefined : {y: -6, scale: 1.08}}
                        >
                            <div className="w-10 h-10 cursor-pointer flex justify-center items-center backdrop-filter backdrop-blur-lg saturate-180 bg-opacity-75 bg-black-200 rounded-lg border border-black-300 transition duration-300 hover:border-cyan-300/70 hover:shadow-[0_0_18px_rgba(34,211,238,0.35)]">
                                <img src={profile.img} alt={profile.img} width={20} height={20}/>
                            </div>
                        </motion.a>
                    ))}
                </div>
            </motion.div>
        </footer>
    );
};
