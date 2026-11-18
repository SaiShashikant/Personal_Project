import {BentoGrid, BentoGridItem} from "@/components/ui/BentoGrid";
import {gridItems} from "@/app/lib/AppConstants";

export const Grid = () => {
    return (
        <section id="about" className="relative z-10 pt-2 pb-12 md:pt-8 md:pb-16">
            <h1 className="heading">
                The screen, and <span className="text-purple">the system behind it</span>
            </h1>
            <p className="text-center text-balance max-w-3xl mx-auto mt-3 mb-4 text-sm sm:text-base md:mt-6 md:mb-10 md:text-lg text-white-200">
                Over the last six years I have built the part people use and the part that runs it. At Kovaad that is the Next.js app and the NestJS services behind chat, auth, and payments. At SEG-PACE it is the React dashboard for procurement, pricing, and finance, plus a little of the backend behind those screens. The same stack now runs AI systems: a LangGraph that can use tools, search that mixes meaning and keywords, and deploys on Google Cloud.
            </p>
            <BentoGrid>
                {gridItems.map(({id, title, description, className, img,
                                imgClassName, titleClassName, spareImg}) => (
                    <BentoGridItem
                        id={id}
                        key={id}
                        title={title}
                        description={description}
                        className={className}
                        img={img}
                        imgClassName={imgClassName}
                        titleClassName={titleClassName}
                        spareImg={spareImg}
                    />
                ))}
            </BentoGrid>
        </section>
    )
}