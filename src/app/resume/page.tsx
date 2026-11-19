import type {Metadata} from "next";
import {HiOutlineDownload} from "react-icons/hi";
import {MagicButton} from "@/components/ui/MagicButton";
import {ResumeViewer} from "@/components/ResumeViewer";
import {resumeFile} from "@/app/lib/AppConstants";

export const metadata: Metadata = {
    title: "Resume — Sai Shashikant",
    description: "Resume of D S N Shashikant, Full Stack + AI Engineer.",
};

export default function ResumePage() {
    return (
        <main className="h-dvh overflow-hidden bg-black-100">
            <iframe
                title="Resume"
                src="/resume/Sai-Shashikant-Resume.html"
                className="fixed inset-x-0 bottom-0 top-16 block w-full border-0 bg-white sm:top-32 md:hidden"
            />
            <section className="fixed inset-x-0 bottom-0 top-16 hidden overflow-y-auto sm:top-32 md:block">
                <div className="mx-auto max-w-4xl px-5 py-8">
                    <ResumeViewer file={resumeFile.path}/>
                </div>
            </section>
            <a href={resumeFile.path} download={resumeFile.downloadName} className="fixed bottom-4 right-4 z-40">
                <MagicButton
                    title="Download PDF"
                    icon={<HiOutlineDownload/>}
                    position="left"
                    className="!mt-0 !h-10 !w-auto"
                />
            </a>
        </main>
    );
}
