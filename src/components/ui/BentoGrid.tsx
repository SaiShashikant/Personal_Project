'use client';

import {cn} from "@/app/lib/utils";
import {motion, useReducedMotion, useScroll, useTransform} from "framer-motion";
import {BackgroundGradientAnimation} from "@/components/ui/GradientBg";
import {GlobeDemo} from "@/components/ui/GridGlobe";
import React, {useEffect, useRef, useState} from "react";
import animationData from "@/app/lib/confetti.json"
import {MagicButton} from "@/components/ui/MagicButton";
import {IoCopyOutline} from "react-icons/io5";

const Confetti = ({play}: {play: boolean}) => {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = container.current;
        if (!el) return;

        let cancelled = false;
        let anim: {destroy: () => void; goToAndPlay: (value: number, isFrame: boolean) => void} | null = null;

        import("lottie-web").then((mod) => {
            if (cancelled || !container.current) return;
            anim = mod.default.loadAnimation({
                container: container.current,
                renderer: "svg",
                loop: false,
                autoplay: false,
                animationData,
                rendererSettings: {preserveAspectRatio: "xMidYMid slice"},
            });
            if (play) anim.goToAndPlay(0, true);
        });

        return () => {
            cancelled = true;
            anim?.destroy();
        };
    }, [play]);

    return <div ref={container} className="h-40 w-40"/>;
};

export const BentoGrid = ({
                              className,
                              children,
                          }: {
    className?: string;
    children?: React.ReactNode;
}) => {
    return (
        <div
            className={cn(
                "grid grid-cols-1 md:grid-cols-6 lg:grid-cols-5 md:grid-row-7 gap-4 lg:gap-8 mx-auto",
                className
            )}
        >
            {children}
        </div>
    );
};

export const BentoGridItem = ({
                                  className,
                                  title,
                                  description,
                                  header,
                                  id,
                                  img,
                                  imgClassName,
                                  titleClassName,
                                  spareImg,
                              }: {
    className?: string;
    title?: string | React.ReactNode;
    description?: string | React.ReactNode;
    header?: React.ReactNode;
    icon?: React.ReactNode;
    id?: number;
    img?: string;
    imgClassName?: string;
    titleClassName?: string;
    spareImg?: string;
}) => {

    const leftLists = ["Next.js", "React", "TypeScript"];
    const rightLists = ["NestJS", "FastAPI", "GCP"];
    const [copied, setCopied] = useState(false);
    const reduce = useReducedMotion();
    const cardRef = useRef<HTMLDivElement>(null);
    const {scrollYProgress} = useScroll({target: cardRef, offset: ["start 92%", "start 40%"]});
    const enterY = useTransform(scrollYProgress, [0, 1], [64, 0]);
    const enterOpacity = useTransform(scrollYProgress, [0, 1], [0.2, 1]);
    const enterScale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
    const glow = useTransform(scrollYProgress, [0, 1], [0, 0.55]);
    const shadow = useTransform(glow, (value) => `0 0 0 1px rgba(103,232,249,${value}), 0 24px 60px -28px rgba(192,132,252,${value})`);

    const handleCopy = () => {
        navigator.clipboard.writeText('saishashikant4@gmail.com')
            .then(() => {
                setCopied(true);
            })
            .catch(err => {
                console.error('Failed to copy text: ', err);
            });
    };

    return (
        <motion.div
            ref={cardRef}
            className={cn(
                "row-span-1 rounded-3xl relative overflow-hidden group/bento hover:shadow-xl transition duration-200 shadow-input dark:shadow-none justify-between flex flex-col space-y-4 border border-white/[0.1]",
                className
            )}
            style={{
                background: "rgb(4,7,29)",
                y: reduce ? 0 : enterY,
                opacity: reduce ? 1 : enterOpacity,
                scale: reduce ? 1 : enterScale,
                boxShadow: reduce ? undefined : shadow,
            }}
            whileHover={reduce ? undefined : {y: -8, borderColor: "rgba(103,232,249,0.45)"}}
        >

            <div className={`${id === 6 ? "flex justify-center h-full" : "h-full"}`}>
                <div className="w-full h-full absolute">
                    {id === 1 && (
                        <div className="absolute inset-x-0 top-2 bottom-24 sm:bottom-28 flex items-center justify-center px-2 sm:px-4">
                            <img
                                src="/kovaad-laptop.jpg"
                                alt="Kovaad on a laptop"
                                className="max-h-full w-full object-contain"
                            />
                        </div>
                    )}
                    {id !== 1 && img && (
                        <img
                            className={cn(imgClassName, 'object-cover, object-center')}
                            src={img}
                            alt={img}
                        />
                    )}
                </div>
                <div className={`absolute right-0 -bottom-5 ${id === 5 && 'w-full opacity-80'}`}>
                    {spareImg && (
                        <img
                            className='object-cover, object-center w-full h-full'
                            src={spareImg}
                            alt={spareImg}
                        />
                    )}
                </div>
                {id === 6 && (
                    <BackgroundGradientAnimation>
                        {/*<div className="absolute z-50 flex items-center justify-center text-white font-bold">*/}
                        {/*</div>*/}
                    </BackgroundGradientAnimation>
                )}

                <div
                    className={cn(titleClassName, 'group-hover/bento:translate-x-2 transition duration-200 relative z-20 h-full min-h-40 flex flex-col px-5 p-5 lg:p-10')}>
                    <div className="font-sans font-extralight text-[#c1c2d3] text-sm md:text-xs lg:text-base z-10">
                        {description}
                    </div>
                    <div className="font-sans font-bold text-lg lg:text-3xl max-w-96 z-10">
                        {title}
                    </div>

                    {id === 2 && (
                        <GlobeDemo/>
                    )}
                    {id === 3 && (
                        <div className="flex gap-1 lg:gap-5 w-fit max-lg:static max-lg:mt-4 max-lg:self-end lg:absolute lg:top-0 lg:-right-2">
                            <div className="flex flex-col gap-3 md:gap-3 lg:gap-8">
                                {leftLists.map((item, i) => (
                                    <span
                                        key={i}
                                        className="lg:py-4 lg:px-3 py-2 px-3 text-xs lg:text-base opacity-50
                                            lg:opacity-100 rounded-lg text-center bg-[#10132E]"
                                    >
                                            {item}
                                    </span>
                                ))}
                                <span className="lg:py-4 lg:px-3 py-4 px-3  rounded-lg text-center bg-[#10132E]"></span>
                            </div>
                            <div className="flex flex-col gap-3 md:gap-3 lg:gap-8">
                                <span className="lg:py-4 lg:px-3 py-4 px-3  rounded-lg text-center bg-[#10132E]"></span>
                                {rightLists.map((item, i) => (
                                    <span
                                        key={i}
                                        className="lg:py-4 lg:px-3 py-2 px-3 text-xs lg:text-base opacity-50
                                            lg:opacity-100 rounded-lg text-center bg-[#10132E]"
                                    >
                                            {item}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                    {id === 6 && (
                        <div className="mt-5 relative">
                            <div className={`absolute -bottom-5 right-0`}>
                                <Confetti play={copied}/>
                            </div>
                            <MagicButton title={copied ? "Email Copied" : "Copy my Email"} icon={<IoCopyOutline/>}
                                         position="left"
                                         otherClasses="bg-[#161a31]" handleClick={handleCopy}/>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
};
