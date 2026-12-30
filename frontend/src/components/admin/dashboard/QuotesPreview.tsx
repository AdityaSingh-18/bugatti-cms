import { useMemo } from "react";

import { useReducedMotion } from "framer-motion";

import { Typewriter } from "react-simple-typewriter";

import type {
    useAdminQuotes,
} from "../../../hooks/useAdminQuotes";

import { PreviewCard } from "./PreviewCard";

type Props = {
    data: ReturnType<typeof useAdminQuotes>;
};

export const QuotesPreview = ({
    data,
}: Props) => {
    const reduced = useReducedMotion();

    // Prepare quotes in display order
    const words = useMemo(
        () => data.quotes.map((quote) => quote.text),
        [data.quotes]
    );

    return (
        <PreviewCard
            title="Quotes"
            path="/admin/quotes"
            label="Manage Quotes"
            resource={data}
        >
            {words.length > 0 && (
                <div
                    className="grid min-h-80 place-items-center rounded-xl
                        bg-zinc-950 px-4 py-8 text-center text-white"
                >
                    {/* Animated homepage quotes */}
                    <blockquote
                        className="w-full min-w-0 max-w-7xl wrap-anywhere
                            font-[Dancing_Script] text-4xl font-bold
                            uppercase lg:text-6xl"
                    >
                        <span className="sr-only">
                            {words.join(" · ")}
                        </span>

                        <span aria-hidden="true">
                            {reduced ? (
                                words[0]
                            ) : (
                                <Typewriter
                                    words={words}
                                    loop
                                    typeSpeed={50}
                                    deleteSpeed={30}
                                    delaySpeed={2500}
                                />
                            )}
                        </span>
                    </blockquote>
                </div>
            )}
        </PreviewCard>
    );
};
