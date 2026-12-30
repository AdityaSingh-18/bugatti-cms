import {
    useRef,
    useState,
} from "react";

import { Link } from "react-router-dom";

import {
    ArrowUpRight,
    Pause,
    Play,
} from "lucide-react";

import type { useAdminBanners } from "../../../hooks/useAdminBanners";

import type { AdminBanner } from "../../../types/banner";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
});

type BannerFrameProps = {
    banner: AdminBanner;
};

// Individual banner preview
const BannerFrame = ({
    banner,
}: BannerFrameProps) => {
    const updatedAt = Date.parse(banner.updatedAt);

    const videoRef = useRef<HTMLVideoElement>(null);

    const [playing, setPlaying] = useState(false);
    const [failed, setFailed] = useState(false);

    // Load video only when requested
    const togglePlayback = async () => {
        const video = videoRef.current;

        if (!video) return;

        if (!video.paused) {
            video.pause();

            return;
        }

        setFailed(false);

        try {
            if (
                !video.hasAttribute("src") ||
                video.error
            ) {
                video.src = banner.video;
            }

            await video.play();
        } catch (error) {
            if (
                error instanceof Error &&
                error.name === "AbortError"
            ) {
                return;
            }

            if (videoRef.current === video) {
                setPlaying(false);
                setFailed(true);
            }
        }
    };

    return (
        <div
            className="relative isolate m-4 flex min-h-80 flex-col
                overflow-hidden rounded-xl bg-radial-[at_50%_30%]
                from-[#34545a] via-[#192b30] to-[#0b1518]
                text-white sm:min-h-92"
        >
            {/* Background video */}
            <video
                ref={videoRef}
                muted
                loop
                playsInline
                preload="none"
                aria-hidden="true"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onError={() => {
                    setPlaying(false);
                    setFailed(true);
                }}
                className="absolute inset-0 -z-20 size-full object-cover"
            />

            <div
                className="absolute inset-0 -z-10 bg-linear-to-t
                    from-black/75 via-black/20 to-black/40"
            />

            {/* Publication status and playback */}
            <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
                <span
                    className="inline-flex items-center gap-2 rounded-full
                        border border-white/20 bg-black/25 px-3 py-1.5
                        text-xs font-medium backdrop-blur-sm"
                >
                    <span
                        className={`size-1.5 rounded-full ${
                            banner.isPublished
                                ? "bg-emerald-300"
                                : "bg-amber-300"
                        }`}
                    />

                    {banner.isPublished ? "Published" : "Draft"}
                </span>

                <button
                    type="button"
                    aria-label={
                        playing
                            ? "Pause banner video"
                            : "Play banner video"
                    }
                    onClick={togglePlayback}
                    className="grid size-10 cursor-pointer place-items-center
                        rounded-full border border-white/30 bg-black/25
                        transition-colors hover:bg-white
                        hover:text-admin-primary"
                >
                    {playing ? (
                        <Pause size={17} />
                    ) : (
                        <Play size={17} />
                    )}
                </button>
            </div>

            {/* Banner content */}
            <div className="flex flex-1 flex-col items-center justify-center
                gap-4 px-6 pb-6 text-center"
            >
                <img
                    src={banner.logo}
                    alt={banner.logoAlt}
                    className="h-16 w-full max-w-80 object-contain
                        invert sm:h-20"
                />

                <p className="max-w-xl wrap-anywhere font-[Barlow_Condensed]
                    text-base uppercase tracking-[2.5px]"
                >
                    {banner.subtitle}
                </p>

                <span
                    className="max-w-full rounded-full border border-white/70
                        px-5 py-2 font-[Barlow_Condensed] text-xs uppercase
                        tracking-[2px] wrap-anywhere"
                >
                    {banner.buttonText}
                </span>

                {failed && (
                    <p role="alert" className="text-sm">
                        Video unavailable. Press play to retry.
                    </p>
                )}
            </div>

            {/* Banner information */}
            <div className="flex flex-wrap items-center justify-between
                gap-2 px-5 pb-5"
            >
                <h3 className="wrap-anywhere text-sm font-medium">
                    {banner.title}
                </h3>

                {Number.isFinite(updatedAt) && (
                    <span className="text-xs text-white/75">
                        Updated {dateFormat.format(updatedAt)}
                    </span>
                )}
            </div>
        </div>
    );
};

// Homepage banner collection
export const BannerPreview = (
    props: ReturnType<typeof useAdminBanners>
) => {
    const {
        hero,
        features,
        isRefreshing,
    } = props;

    const [selectedId, setSelectedId] = useState<number | null>(
        null
    );

    const banners = hero.data
        ? [hero.data, ...features.data]
        : features.data;

    const current = banners.find(
        (banner) => banner.id === selectedId
    ) ?? banners[0];

    return (
        <section
            aria-label="Homepage banners"
            className="rounded-2xl border border-admin-border
                bg-admin-card shadow-admin-card"
        >
            {/* Header */}
            <header className="flex flex-wrap items-center justify-between
                gap-3 border-b border-admin-border p-5"
            >
                <h2 className="text-lg font-semibold tracking-tight text-admin-text">
                    Homepage Banners
                </h2>

                <Link
                    to="/admin/banners"
                    className="inline-flex items-center gap-2 text-sm
                        font-medium text-admin-primary
                        hover:text-admin-primary-hover"
                >
                    Manage Banners

                    <ArrowUpRight size={16} />
                </Link>
            </header>

            {/* Banner selection */}
            {banners.length > 0 && (
                <div className="flex flex-wrap gap-2 px-4 pt-4">
                    {banners.map((banner) => (
                        <button
                            key={banner.id}
                            type="button"
                            aria-pressed={current.id === banner.id}
                            onClick={() => setSelectedId(banner.id)}
                            className="cursor-pointer rounded-full
                                bg-admin-sidebar px-4 py-2 text-xs
                                font-medium text-admin-muted
                                transition-colors hover:text-admin-primary
                                aria-pressed:bg-admin-primary
                                aria-pressed:text-white"
                        >
                            {banner.type === "hero"
                                ? "Hero"
                                : `Feature ${String(
                                    banner.displayOrder
                                ).padStart(2, "0")}`}
                        </button>
                    ))}
                </div>
            )}

            {/* Selected banner */}
            {current ? (
                <BannerFrame
                    key={current.id}
                    banner={current}
                />
            ) : isRefreshing ? (
                <div
                    role="status"
                    aria-label="Loading banners"
                    className="m-4 min-h-80 rounded-xl bg-admin-sidebar
                        motion-safe:animate-pulse"
                />
            ) : !hero.error && !features.error ? (
                <p className="p-10 text-center text-sm text-admin-muted">
                    No banners yet.
                </p>
            ) : null}

            {/* Independent error handling */}
            {[hero, features].map((resource, index) =>
                resource.error && (
                    <div
                        key={index}
                        role="alert"
                        className="flex items-center justify-between
                            gap-3 p-4 text-sm"
                    >
                        Could not load{" "}
                        {index === 0
                            ? "the hero"
                            : "feature sections"}.

                        <button
                            type="button"
                            onClick={resource.refetch}
                            className="cursor-pointer font-medium
                                text-admin-primary underline"
                        >
                            Retry
                        </button>
                    </div>
                )
            )}
        </section>
    );
};
