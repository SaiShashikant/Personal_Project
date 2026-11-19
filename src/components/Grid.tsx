import {AboutStage} from "@/components/AboutStage";
import {BentoGrid, BentoGridItem} from "@/components/ui/BentoGrid";
import {gridItems} from "@/app/lib/AppConstants";

export const Grid = () => {
    return (
        <section id="about" className="relative z-10 pt-8 pb-12 md:pt-16 md:pb-16">
            <AboutStage/>
            <div data-nav-spot>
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
            </div>
        </section>
    )
}