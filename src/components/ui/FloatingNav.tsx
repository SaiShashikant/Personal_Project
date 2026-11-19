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
    const locked = alwaysVisible || pathname === "/resume" || pathname === "/systems-lab";
    const previousScroll = useRef(0);
    const headerRef = useRef<HTMLDivElement>(null);
    const pinVisible = useRef(false);
    const pinToken = useRef(0);

    const [visible, setVisible] = useState(true);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (locked) {
            return;
        }
        const onScroll = () => {
            const current = window.scrollY;
            const previous = previousScroll.current;
            previousScroll.current = current;
            const nearBottom = window.innerHeight + current >= document.documentElement.scrollHeight - 120;
            if (pinVisible.current || current < 48 || current < previous || nearBottom) {
                setVisible(true);
            } else {
                setVisible(false);
            }
        };
        previousScroll.current = window.scrollY;
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, [locked]);

    const shown = locked || visible || open;

    const scrollToItem = (link: string) => {
        const hash = link.slice(link.indexOf("#") + 1);
        const target = document.getElementById(hash);
        if (!target) {
            return;
        }
        const token = pinToken.current + 1;
        pinToken.current = token;
        pinVisible.current = true;
        setVisible(true);
        const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 96;
        const headerHeight = Math.max(headerBottom, window.innerWidth >= 640 ? 112 : 64);
        let top = 0;
        if (hash !== "home") {
            const spot = target.querySelector<HTMLElement>("[data-nav-spot]");
            const heading = target.querySelector<HTMLElement>("[data-nav-heading]");
            if (spot) {
                const stickyTop = heading ? parseFloat(getComputedStyle(heading).top) || headerHeight : headerHeight;
                const blockHeight = heading?.getBoundingClientRect().height ?? 0;
                const desired = Math.min(stickyTop + blockHeight + 20, window.innerHeight * 0.62);
                top = spot.getBoundingClientRect().top + window.scrollY - desired;
            } else if (heading) {
                top = heading.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
            } else {
                top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
            }
        }
        window.scrollTo({top: Math.max(0, top), behavior: "smooth"});
        window.setTimeout(() => {
            if (pinToken.current === token) {
                pinVisible.current = false;
            }
        }, 1800);
        window.history.pushState(null, "", `/#${hash}`);
    };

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
            <Link
                key={`link=${idx}`}
                href={navItem.link}
                className={itemClass}
                onClick={(event) => {
                    setOpen(false);
                    if (!navItem.link.includes("#") || !document.getElementById(navItem.link.slice(navItem.link.indexOf("#") + 1))) {
                        return;
                    }
                    event.preventDefault();
                    window.setTimeout(() => scrollToItem(navItem.link), 0);
                }}
            >
                {label}
            </Link>
        );
    });

    return (
        <AnimatePresence mode="wait">
            <motion.div
                ref={headerRef}
                data-site-header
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
                    "fixed inset-x-0 top-2 z-[5000] mx-auto w-max max-w-[calc(100vw-1.5rem)] rounded-2xl border border-white/[0.2] bg-black-100/80 px-5 py-3 shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.1),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.08)] backdrop-blur-md sm:top-10 sm:px-8 sm:py-5",
                    className
                )}
            >
                <div className="flex items-center justify-end sm:hidden">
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
                    <nav id="site-menu" className="mt-1 flex flex-col sm:hidden">
                        {links(true)}
                    </nav>
                ) : null}
                <nav className="hidden items-center justify-center gap-4 sm:flex">
                    {links(false)}
                </nav>
            </motion.div>
        </AnimatePresence>
    );
};
