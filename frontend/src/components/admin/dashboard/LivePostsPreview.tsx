import {
    Heart,
    MessageCircle,
} from "lucide-react";

import type {
    useAdminLivePosts,
} from "../../../hooks/useAdminLivePosts";

import {
    formatEngagement,
} from "../../../lib/formatEngagement";

import { PreviewCard } from "./PreviewCard";

type Props = {
    data: ReturnType<typeof useAdminLivePosts>;
};

export const LivePostsPreview = ({
    data,
}: Props) => {
    const posts = data.posts.filter(
        (post) => post.isPublished
    );

    // Total published engagement
    const likes = posts.reduce(
        (total, post) => total + post.likeCount,
        0
    );

    const comments = posts.reduce(
        (total, post) => total + post.commentCount,
        0
    );

    return (
        <PreviewCard
            title="Bugatti Live"
            path="/admin/posts"
            label="Manage Posts"
            resource={data}
        >
            {posts.length > 0 && (
                <>
                    {/* Published post gallery */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-4">
                        {posts.slice(0, 6).map((post) => (
                            <figure
                                key={post.id}
                                className="group relative aspect-4/5 min-w-0 sm:aspect-4/3
                                    overflow-hidden rounded-xl bg-zinc-900"
                            >
                                <img
                                    src={post.image}
                                    alt={post.imageAlt}
                                    loading="lazy"
                                    className="absolute inset-0 size-full
                                        object-cover motion-safe:transition-transform
                                        motion-safe:group-hover:scale-105"
                                />

                                {/* Engagement overlay */}
                                <figcaption
                                    className="absolute inset-x-0 bottom-0
                                        flex flex-col gap-1 bg-linear-to-t
                                        from-black/90 to-transparent
                                        px-1.5 pt-8 pb-2 text-[10px] text-white
                                        sm:flex-row sm:flex-wrap sm:gap-3
                                        sm:px-3 sm:pb-3 sm:text-xs"
                                >
                                    <span className="flex items-center gap-1">
                                        <Heart size={13} />

                                        <span className="sr-only">
                                            Likes{" "}
                                        </span>

                                        {formatEngagement(post.likeCount)}
                                    </span>

                                    <span className="flex items-center gap-1">
                                        <MessageCircle size={13} />

                                        <span className="sr-only">
                                            Comments{" "}
                                        </span>

                                        {formatEngagement(post.commentCount)}
                                    </span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>

                    {/* Total engagement */}
                    <div
                        className="mt-4 flex flex-wrap justify-between
                            gap-2 text-xs text-admin-muted"
                    >
                        <span>
                            All published posts
                        </span>

                        <span>
                            {formatEngagement(likes)} likes · {formatEngagement(comments)} comments
                        </span>
                    </div>
                </>
            )}
        </PreviewCard>
    );
};
