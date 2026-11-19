import {Hero} from "@/components/Hero";
import {Grid} from "@/components/Grid";
import {Experience} from "@/components/Experience";
import {Approach} from "@/components/Approach";
import {Footer} from "@/components/Footer";
import {RecentProjects} from "@/components/RecentProjects";
import {Testimonials} from "@/components/Testimonials";

export default function Home() {
    return (
        <main className="relative flex flex-col overflow-clip bg-black-100">
            <Hero/>
            <div className="relative z-10 mx-auto w-full max-w-7xl bg-black-100 px-5 pt-8 sm:px-10">
                    <Grid/>
                    <RecentProjects/>
                    <Experience/>
                    <Testimonials/>
                    <Approach/>
                    <Footer/>
            </div>
        </main>
    );
}
