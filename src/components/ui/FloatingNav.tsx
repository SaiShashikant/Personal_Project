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
    const [open, setOpen] = useState(false);

    useEffect(() => {
        setOpen(false);
    }, [pathname]);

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

    const shown = alwaysVisible || visible || open;

    const links = (stacked: boolean) => navItems.map((navItem, idx: number) => {
        const active = !navItem.link.includes("#") && pathname === navItem.link;
        const itemClass = cn(
            "relative flex items-center text-neutral-50",
            stacked
                ? "border-b border-white/10 px-1 py-3.5 text-base last:border-b-0"
                : "shrink-0 justify-center text-sm",
            active && "text-purple"
        );
        const label = <span className="whitespace-nowrap">{navItem.name}</span>;
        if (navItem.download) {
            return (
                <a key={`link=${idx}`} href={navItem.link} download={navItem.download} className={itemClass} onClick={() => setOpen(false)}>
                    {label}
                </a>
            );
        }
        return (
            <Link key={`link=${idx}`} href={navItem.link} className={itemClass} onClick={() => setOpen(false)}>
                {label}
            </Link>
        );
    });

    return (
        <AnimatePresence mode="wait">
            <motion.div
                initial={{
                    opacity: 1,
                    y: 0,
                }}
                animate={{
                    y: shown ? 0 : -100,
                    opacity: shown ? 1 : 0,
                }}
                transition={{
                    duration: 0.2,
                }}
                className={cn(
                    "fixed inset-x-0 top-0 z-[5000] border-b border-white/15 bg-black-100/80 backdrop-blur-md",
                    className
                )}
            >
                <div className="flex items-center justify-end px-5 py-3 sm:hidden">
                    <button
                        type="button"
                        className="text-sm text-neutral-50"
                        aria-expanded={open}
                        aria-controls="site-menu"
                        onClick={() => setOpen((current) => !current)}
                    >
                        {open ? "Close" : "Menu"}
                    </button>
                </div>
                {open ? (
                    <nav id="site-menu" className="flex flex-col px-5 pb-2 sm:hidden">
                        {links(true)}
                    </nav>
                ) : null}
                <nav className="hidden w-full items-center justify-center gap-4 px-8 py-4 sm:flex">
                    {links(false)}
                </nav>
            </motion.div>
        </AnimatePresence>
    );
};
