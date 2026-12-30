import type {
    useAdminBrandStories,
} from "../../../hooks/useAdminBrandStories";

import { PreviewCard } from "./PreviewCard";

type Props = {
    data: ReturnType<typeof useAdminBrandStories>;
};

export const BrandStoriesPreview = ({
    data,
}: Props) => {
    const stories = data.stories
        .filter((story) => story.isPublished)
        .slice(0, 3);

    return (
        <PreviewCard
            title="Brand Stories"
            path="/admin/brand-stories"
            label="Manage Stories"
            resource={data}
        >
            {stories.length > 0 && (
                <div
                    className="grid flex-1
                        grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]
                        gap-4"
                >
                    {stories.map((story) => (
                        <article
                            key={story.id}
                            className="group relative isolate flex min-h-60
                                flex-col justify-between gap-8 overflow-hidden
                                rounded-xl bg-zinc-900 p-5 text-white"
                        >
                            {/* Story image */}
                            <img
                                src={story.image}
                                alt={story.imageAlt}
                                loading="lazy"
                                className="absolute inset-0 -z-20 size-full
                                    object-cover motion-safe:transition-transform
                                    duration-500 motion-safe:group-hover:scale-105"
                            />

                            {/* Image overlay */}
                            <div
                                className="absolute inset-0 -z-10
                                    bg-linear-to-t from-black/90
                                    via-black/20 to-black/35"
                            />

                            {/* Display position */}
                            <span
                                className="self-start rounded-full
                                    bg-black/40 px-3 py-1.5
                                    text-xs tabular-nums"
                            >
                                {String(story.displayOrder).padStart(2, "0")}
                            </span>

                            {/* Story information */}
                            <div className="min-w-0">
                                <h3
                                    className="line-clamp-2 wrap-anywhere
                                        text-xl font-semibold"
                                >
                                    {story.title}
                                </h3>

                                <p
                                    className="mt-1 truncate
                                        font-[Barlow_Condensed]
                                        text-xs uppercase tracking-[2px]"
                                >
                                    {story.buttonText}
                                </p>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </PreviewCard>
    );
};
