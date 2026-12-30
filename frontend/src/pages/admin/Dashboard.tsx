import { ArrowUpRight } from "lucide-react";

import { StatCard } from "../../components/admin/dashboard/StatCard";
import { CarPreview } from "../../components/admin/dashboard/CarPreview";
import { BannerPreview } from "../../components/admin/dashboard/BannerPreview";
import { BrandStoriesPreview } from "../../components/admin/dashboard/BrandStoriesPreview";
import { LivePostsPreview } from "../../components/admin/dashboard/LivePostsPreview";
import { QuotesPreview } from "../../components/admin/dashboard/QuotesPreview";
import { RecentlyUpdated } from "../../components/admin/dashboard/RecentlyUpdated";

import { getDashboardStats } from "../../data/dashboardData";

import { useAdminBanners } from "../../hooks/useAdminBanners";
import { useAdminBrandStories } from "../../hooks/useAdminBrandStories";
import { useCars } from "../../hooks/useCars";
import { useAdminLivePosts } from "../../hooks/useAdminLivePosts";
import { useAdminQuotes } from "../../hooks/useAdminQuotes";

export const Dashboard = () => {
    const carData = useCars("admin");

    const stories = useAdminBrandStories();

    const posts = useAdminLivePosts();

    const quoteData = useAdminQuotes();

    const banners = useAdminBanners();

    const {
        hero,
        features,
    } = banners;

    const resources = [
        carData,
        stories,
        posts,
        quoteData,
        hero,
        features,
    ];

    // Combine recently updated content
    const updates = [
        ...(hero.data ? [hero.data] : []).map((banner) => ({
            ...banner,
            section: "Hero",
            path: "/admin/banners",
        })),

        ...features.data.map((banner) => ({
            ...banner,
            section: "Feature",
            path: "/admin/banners",
        })),

        ...stories.stories.map((story) => ({
            ...story,
            section: "Brand Story",
            path: "/admin/brand-stories",
        })),

        ...carData.cars.map((car) => ({
            ...car,
            title: car.name,
            section: "Car",
            path: "/admin/cars",
        })),

        ...posts.posts.map((post) => ({
            ...post,
            title: post.imageAlt,
            section: "Live Post",
            path: "/admin/posts",
        })),

        ...quoteData.quotes.map((quote) => ({
            ...quote,
            title: quote.text,
            section: "Quote",
            path: "/admin/quotes",
        })),
    ];

    // Dashboard statistics
    const dashboardStats = getDashboardStats({
        carCount:
            carData.isLoading || carData.error
                ? "—"
                : carData.cars.length,

        brandStoryCount:
            stories.isLoading || stories.error
                ? "—"
                : stories.counts.all,

        postCount:
            posts.isLoading || posts.error
                ? "—"
                : posts.counts.all,

        quoteCount:
            quoteData.isLoading || quoteData.error
                ? "—"
                : quoteData.quotes.length,
    });

    // Published content statistics
    const published: Record<string, number | undefined> = {
        "/admin/cars": carData.cars.filter(
            (car) => car.isPublished
        ).length,

        "/admin/brand-stories": stories.counts.published,

        "/admin/posts": posts.counts.published,
    };

    return (
        <div className="space-y-6 px-4 py-5 sm:px-6 md:px-8 md:pb-8">

            {/* Dashboard header */}
            <header
                className="flex flex-wrap items-center
                    justify-between gap-4"
            >
                <div>
                    <h1 className="text-3xl font-semibold tracking-tight text-admin-text">
                        Dashboard
                    </h1>

                    <p className="mt-2 text-sm text-admin-muted">
                        Manage your website content.
                    </p>
                </div>

                <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl
                        border border-admin-border bg-admin-card
                        px-4 py-2.5 text-sm font-medium text-admin-primary
                        transition-colors hover:bg-admin-primary-light"
                >
                    View website

                    <ArrowUpRight size={16} />
                </a>
            </header>

            {/* Content statistics */}
            <section
                aria-label="Content statistics"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                {dashboardStats.map((stat, index) => (
                    <StatCard
                        key={stat.id}
                        {...stat}
                        index={index}
                        published={published[stat.path]}
                    />
                ))}
            </section>

            {/* Recent updates and car collection */}
            <div className="grid gap-6 xl:grid-cols-2">
                <RecentlyUpdated
                    items={updates}
                    pending={resources.some(
                        (resource) => resource.isLoading
                    )}
                    partial={resources.some(
                        (resource) => Boolean(resource.error)
                    )}
                />

                {carData.isLoading ? (
                    <div
                        role="status"
                        aria-label="Loading car preview"
                        className="flex min-h-80 flex-col gap-4
                            rounded-2xl border border-admin-border
                            bg-admin-card p-5 shadow-admin-card
                            motion-safe:animate-pulse"
                    >
                        <div className="h-6 w-40 rounded-lg bg-admin-sidebar" />

                        <div className="min-h-64 flex-1 rounded-xl bg-admin-sidebar" />

                        <div className="h-5 w-28 rounded-lg bg-admin-sidebar" />
                    </div>
                ) : carData.error ? (
                    <div
                        role="alert"
                        className="flex min-h-80 flex-col items-center
                            justify-center gap-4 rounded-2xl
                            border border-admin-border bg-admin-card
                            p-6 shadow-admin-card"
                    >
                        <p className="text-sm text-admin-muted">
                            Unable to load the car collection.
                        </p>

                        <button
                            type="button"
                            onClick={carData.refetch}
                            className="cursor-pointer rounded-xl
                                bg-admin-primary-light px-5 py-2.5
                                text-sm font-medium text-admin-primary
                                hover:bg-admin-primary hover:text-white"
                        >
                            Try again
                        </button>
                    </div>
                ) : (
                    <CarPreview cars={carData.cars} />
                )}
            </div>

            {/* Homepage banners */}
            <BannerPreview {...banners} />

            {/* Brand stories */}
            <BrandStoriesPreview data={stories} />

            {/* Bugatti Live */}
            <LivePostsPreview data={posts} />

            {/* Animated quotes */}
            <QuotesPreview data={quoteData} />
        </div>
    );
};
