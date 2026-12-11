export const resumeFile = {
    path: `/Sai-Shashikant-Resume.pdf?v=${process.env.NEXT_PUBLIC_RESUME_VERSION}`,
    downloadName: "Sai-Shashikant-Resume.pdf",
};

export const navItems = [
    {name: "Home", link: "/#home"},
    {name: "About", link: "/#about"},
    {name: "Projects", link: "/#projects"},
    {name: "Testimonials", link: "/#testimonials"},
    {name: "Contact", link: "/#contact"},
    {name: "Resume", link: "/resume"},
    {name: "Ask me", link: "/systems-lab"},
];

export const gridItems = [
    {
        id: 1,
        title: "Kovaad on the screen, NestJS behind it",
        description: "",
        className: "lg:col-span-3 md:col-span-6 md:row-span-4 min-h-[16rem] sm:min-h-[18rem] lg:min-h-[22rem]",
        imgClassName: "w-full h-full",
        titleClassName: "justify-end",
        img: "",
        spareImg: "",
    },
    {
        id: 2,
        title: "Based in India, working hybrid",
        description: "",
        className: "lg:col-span-2 md:col-span-3 md:row-span-2",
        imgClassName: "",
        titleClassName: "justify-start",
        img: "",
        spareImg: "",
    },
    {
        id: 3,
        title: "My tech stack",
        description: "Next.js, NestJS, FastAPI, and Google Cloud",
        className: "lg:col-span-2 md:col-span-3 md:row-span-2",
        imgClassName: "",
        titleClassName: "justify-center",
        img: "",
        spareImg: "",
    },
    {
        id: 4,
        title: "LangGraph, search, and Cloud Run",
        description: "",
        className: "lg:col-span-2 md:col-span-3 md:row-span-1",
        imgClassName: "",
        titleClassName: "justify-start",
        img: "/grid.svg",
        spareImg: "/b4.svg",
    },

    {
        id: 5,
        title: "Shipping Kovaad since Oct 2020",
        description: "Still on the product",
        className: "md:col-span-3 md:row-span-2",
        imgClassName: "absolute right-0 bottom-0 md:w-96 w-60",
        titleClassName: "justify-center md:justify-start lg:justify-center",
        img: "/b5.svg",
        spareImg: "/grid.svg",
    },
    {
        id: 6,
        title: "Do you want to start a project together?",
        description: "",
        className: "lg:col-span-2 md:col-span-3 md:row-span-1",
        imgClassName: "",
        titleClassName: "justify-center md:max-w-full max-w-60 text-center",
        img: "",
        spareImg: "",
    },
];

export const projects = [
    {
        id: 3,
        title: "Ask me",
        des: "Gemini answers from retrieved passages. LangGraph, a stateless MCP server, hybrid search, and Google Cloud Run.",
        img: "/systems-lab.svg",
        iconLists: ["/next.svg", "/ts.svg", "/dock.svg", "/cloud.svg", "/re.svg"],
        link: "/systems-lab",
        cta: "Open the project",
    },
    {
        id: 1,
        title: "Kovaad",
        des: "AI conversation training for children. Next.js, NestJS, and a system prompt with a per-turn control line for each coaching reply.",
        img: "/kovaad-logo.png",
        fit: "contain",
        iconLists: ["/next.svg", "/ts.svg", "/re.svg", "/tail.svg", "/dock.svg"],
        link: "https://kovaad.ai",
        cta: "Check Live Site",
    },
    {
        id: 2,
        title: "SEG-PACE",
        des: "Manufacturing procurement, pricing, and finance. Sai built the React dashboard and made a little of the backend.",
        img: "/seg-pace.svg",
        fit: "contain",
        iconLists: ["/re.svg", "/ts.svg", "/tail.svg", "/dock.svg", "/cloud.svg"],
    },
];

export const testimonials = [
    {
        quote: "I have had the pleasure of working with Sai Shashikant at Kovaad for the past year, where he joined our team as a fresher and has since made remarkable progress as a Full-Stack Developer. Sai has consistently demonstrated intelligence, dedication, and a strong work ethic throughout his tenure.\n\nSai is proficient in a range of modern technologies, including React, Next.js, and NestJS, and has hands-on experience with Docker, Google Cloud Run, and Github Actions. Over the past year, he has become highly dependable in handling frontend requirements independently and delivers quality solutions with minimal supervision. While he occasionally seeks guidance for complex backend logic, once the requirements are explained, he is able to implement robust and effective solutions.\n\nSai’s positive attitude and professionalism make him a joy to work with. He is always eager to learn and takes feedback constructively, which has contributed significantly to his rapid growth. His reliability and cheerful demeanor have made him a valued member of our team.",
        name: "Pradeep Gudipati",
        title: "Kovaad Technologies",
        link: "https://www.linkedin.com/in/pradeepgudipati",
    },
];

export const workExperience = [
    {
        id: 1,
        title: "Kovaad · Senior full-stack and AI",
        desc: "Oct 2020 – present. Next.js, NestJS, and production system prompts for each coaching reply, plus chat, auth, payments, and real-time voice.",
        className: "md:col-span-2",
        thumbnail: "/exp1.svg",
    },
    {
        id: 2,
        title: "SEG-PACE · Frontend contract",
        desc: "Jan 2026 – Aug 2026, Vindago. React dashboard for procurement, pricing, and finance, and a little of the backend.",
        className: "md:col-span-2",
        thumbnail: "/exp2.svg",
    },
    {
        id: 3,
        title: "Ask me",
        desc: "Gemini answers from up to six retrieved passages. LangGraph, a stateless MCP server, hybrid search, Postgres, and Cloud Run.",
        className: "md:col-span-2",
        thumbnail: "/exp3.svg",
    },
    {
        id: 4,
        title: "The stack I ship with",
        desc: "TypeScript, Next.js, React, NestJS, FastAPI, PostgreSQL, Redis, Docker, Google Cloud, and Azure.",
        className: "md:col-span-2",
        thumbnail: "/exp4.svg",
    },
];

export const socialMedia = [
    {
        id: 1,
        img: "/git.svg",
        link: "https://github.com/SaiShashikant",
    },
    {
        id: 2,
        img: "/twit.svg",
        link: "https://x.com/crazyatom24",
    },
    {
        id: 3,
        img: "/link.svg",
        link: "https://www.linkedin.com/in/shashikant987/",

    },
];
