"use client";

import {useEffect, useRef, useState} from "react";
import {Document, Page, pdfjs} from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import {ResumePlaceholder} from "@/components/ResumePlaceholder";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
).toString();

const MAX_PAGE_WIDTH = 816;
const SECTION_GAP_PT = 20;

type PageSeam = { width: number; height: number; top: number; bottom: number };

export const ResumeDocument = ({file}: { file: string }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState<number>();
    const [seams, setSeams] = useState<PageSeam[]>([]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const observer = new ResizeObserver(([entry]) =>
            setWidth(Math.min(entry.contentRect.width, MAX_PAGE_WIDTH)),
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={containerRef} className="mx-auto w-full max-w-[816px] overflow-hidden rounded-lg bg-white shadow-2xl">
            <Document
                file={file}
                onLoadSuccess={async (pdf) => {
                    const next: PageSeam[] = [];
                    for (let number = 1; number <= pdf.numPages; number++) {
                        const page = await pdf.getPage(number);
                        const [x0, y0, x1, y1] = page.view;
                        const text = await page.getTextContent();
                        const baselines = text.items.flatMap((item) =>
                            "str" in item && item.str.trim() ? [item.transform[5]] : [],
                        );
                        next.push({
                            width: x1 - x0,
                            height: y1 - y0,
                            top: baselines.length ? y1 - y0 - Math.max(...baselines) : 0,
                            bottom: baselines.length ? Math.min(...baselines) : 0,
                        });
                    }
                    setSeams(next);
                }}
                loading={<ResumePlaceholder/>}
                error={<ResumePlaceholder message="Couldn't display the resume here. Use the Download PDF button above."/>}
                externalLinkTarget="_blank"
                className="flex flex-col"
            >
                {width !== undefined &&
                    seams.map((seam, i) => {
                        const renderedHeight = width * (seam.height / seam.width);
                        const keep = SECTION_GAP_PT / 2;
                        const cropTop = i === 0 ? 0 : Math.max(0, seam.top - keep) / seam.height * renderedHeight;
                        const cropBottom = i === seams.length - 1 ? 0 : Math.max(0, seam.bottom - keep) / seam.height * renderedHeight;
                        return (
                            <div key={i} className="overflow-hidden" style={{height: renderedHeight - cropTop - cropBottom}}>
                                <div style={{marginTop: -cropTop}}>
                                    <Page pageNumber={i + 1} width={width}/>
                                </div>
                            </div>
                        );
                    })}
            </Document>
        </div>
    );
};
