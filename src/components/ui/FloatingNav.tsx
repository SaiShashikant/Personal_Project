"use client";
import React, {useEffect, useRef, useState} from "react";
import {AnimatePresence, motion} from "framer-motion";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {cn} from "@/app/lib/utils";

export const FloatingNav = ({
                                navItems,
                                className,
                                alwaysVisible = false,
                            }: {
    navItems: {
        name: string;
        link: string;
        icon?: React.ReactElement;
        download?: string;
    }[];
    className?: string;
    alwaysVisible?: boolean;
}) => {
    const pathname = usePathname();
    const previousScroll = useRef(0);

    const [visible, setVisible] = useState(true);

    useEffect(() => {
        if (alwaysVisible) {
            return;
        }
        const onScroll = () => {
            const current = window.scrollY;
            const previous = previousScroll.current;
            previousScroll.current = current;
            if (current < 48 || current < previous) {
                setVisible(true);
            } else {
                setVisible(false);
            }
        };
        previousScroll.current = window.scrollY;
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, [alwaysVisible]);

    return (
        <AnimatePresence mode="wait">
            <motion.div
                initial={{
                    opacity: 1,
                    y: 0,
                }}
                animate={{
                    y: alwaysVisible || visible ? 0 : -100,
                    opacity: alwaysVisible || visible ? 1 : 0,
                }}
                transition={{
                    duration: 0.2,
                }}
                className={cn(
                    "grid w-[calc(100vw-1rem)] grid-cols-3 justify-items-center gap-x-1 gap-y-0.5 rounded-2xl border border-white/[0.2] bg-black-100 px-2 py-1.5 fixed top-2 inset-x-0 mx-auto shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.1),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.08)] z-[5000] sm:flex sm:w-auto sm:max-w-fit sm:items-center sm:justify-center sm:gap-4 sm:top-10 sm:px-8 sm:py-5 dark:border-white/[0.2]",
                    className
                )}
            >
                {navItems.map((navItem, idx: number) => {
                    const active = !navItem.link.includes("#") && pathname === navItem.link;
                    const className = cn(
                        "relative flex shrink-0 items-center justify-center space-x-1 rounded-full px-1 py-1 text-center text-neutral-600 hover:text-neutral-500 dark:hover:text-neutral-300 sm:px-0 sm:py-0",
                        active ? "bg-white/10 text-purple dark:text-purple sm:bg-transparent" : "dark:text-neutral-50"
                    );
                    const label = (
                        <>
                            <span className="block sm:hidden">{navItem.icon}</span>
                            <span className="whitespace-nowrap text-[11px] leading-none sm:text-sm !cursor-pointer">{navItem.name}</span>
                        </>
                    );
                    if (navItem.download) {
                        return (
                            <a key={`link=${idx}`} href={navItem.link} download={navItem.download} className={className}>
                                {label}
                            </a>
                        );
                    }
                    return (
                        <Link key={`link=${idx}`} href={navItem.link} className={className}>
                            {label}
                        </Link>
                    );
                })}
            </motion.div>
        </AnimatePresence>
    );
};
