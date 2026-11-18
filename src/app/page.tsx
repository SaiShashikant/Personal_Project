import {Hero} from "@/components/Hero";
import {FloatingNav} from "@/components/ui/FloatingNav";
import {Grid} from "@/components/Grid";
import {navItems} from "@/app/lib/AppConstants";
import {Experience} from "@/components/Experience";
import {Approach} from "@/components/Approach";
import {Footer} from "@/components/Footer";
import {RecentProjects} from "@/components/RecentProjects";
import {Testimonials} from "@/components/Testimonials";

export default function Home() {
    return (
        <main className="relative bg-black-100 flex justify-center items-center
                flex-col overflow-clip mx-auto sm:px-10 px-5">
            <div className="max-w-7xl w-full">
                <FloatingNav navItems={navItems}/>
                <Hero/>
                <div className="relative z-10">
                    <Grid/>
                    <RecentProjects/>
                    <Experience/>
                    <Testimonials/>
                    <Approach/>
                    <Footer/>
                </div>
            </div>
        </main>
    );
}
