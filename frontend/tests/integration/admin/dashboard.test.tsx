// @vitest-environment jsdom

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    act,
    cleanup,
    render,
    screen,
    waitFor,
    within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router-dom";

import { Dashboard } from "../../../src/pages/admin/Dashboard";

// Enable animations for quote rotation testing
vi.mock("framer-motion", async (original) => ({
    ...await original<typeof import("framer-motion")>(),
    useReducedMotion: () => false,
}));

// Restore test environment
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

// Generate consistent update timestamps
const updated = (day: number) =>
    new Date(Date.UTC(2026, 11, day)).toISOString();

// Hero banner
const hero = {
    id: 1,
    type: "hero",
    title: "Tourbillon",
    subtitle: "Born from speed",
    video: "/video",
    logo: "/logo",
    logoAlt: "Tourbillon logo",
    buttonText: "Explore",
    isPublished: true,
    displayOrder: 0,
    updatedAt: updated(4),
};

// Feature banner
const feature = {
    ...hero,
    id: 2,
    type: "feature",
    title: "Solitaire",
    subtitle: "A new era",
    video: "/feature",
    isPublished: false,
    displayOrder: 1,
    updatedAt: updated(3),
};

// Brand Story
const story = {
    id: 3,
    title: "Heritage",
    image: "/story",
    imageAlt: "Factory",
    buttonText: "Discover",
    isPublished: true,
    displayOrder: 1,
    updatedAt: updated(5),
};

// Live Post
const post = {
    id: 4,
    imageId: 9,
    image: "/post",
    imageAlt: "Showroom",
    likeCount: 5500,
    commentCount: 19,
    isPublished: true,
    displayOrder: 1,
    createdAt: updated(1),
    updatedAt: updated(6),
};

// Car
const car = {
    id: 5,
    name: "Chiron",
    img: "/car",
    imgAlt: "Blue Chiron",
    text: "Performance",
    logo: "/logo",
    video: null,
    isPublished: true,
    displayOrder: 1,
    updatedAt: updated(8),
};

// Quotes
const quotes = [
    {
        id: 1,
        text: "First quote",
        displayOrder: 1,
        updatedAt: updated(7),
    },
    {
        id: 2,
        text: "Second quote",
        displayOrder: 2,
        updatedAt: updated(2),
    },
];

// Mock dashboard API resources
const resources: Record<string, unknown> = {
    "/api/admin/hero": hero,

    "/api/admin/features": [
        feature,
    ],

    "/api/admin/brand-stories": [
        story,
        {
            ...story,
            id: 8,
            imageAlt: "Draft story",
            isPublished: false,
            displayOrder: null,
            updatedAt: updated(1),
        },
    ],

    "/api/admin/posts": [
        post,
        {
            ...post,
            id: 9,
            imageAlt: "Draft post",
            isPublished: false,
            displayOrder: null,
            updatedAt: updated(1),
        },
    ],

    "/api/admin/cars": [
        car,
        {
            ...car,
            id: 6,
            name: "Divo",
            isPublished: false,
            displayOrder: 2,
            updatedAt: updated(1),
        },
    ],

    "/api/admin/quotes": quotes,
};

// Render dashboard with controlled API responses
const setup = ({
    emptyBanners = false,
    failHeroOnce = false,
} = {}) => {
    const data = { ...resources };

    if (emptyBanners) {
        data["/api/admin/hero"] = null;
        data["/api/admin/features"] = [];
    }

    const fetchMock = vi.fn<typeof fetch>(
        async (url, options) => {
            const path = String(url);

            if (
                !Object.hasOwn(data, path) ||
                (options?.method ?? "GET") !== "GET"
            ) {
                throw new Error(
                    `Unexpected request to ${path}`
                );
            }

            // Simulate a temporary hero request failure
            if (
                path === "/api/admin/hero" &&
                failHeroOnce
            ) {
                failHeroOnce = false;

                return Response.json(
                    {
                        success: false,
                        message: "Unavailable",
                    },
                    {
                        status: 500,
                    }
                );
            }

            return Response.json({
                success: true,
                data: data[path],
            });
        }
    );

    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();

    render(
        <MemoryRouter>
            <Dashboard />
        </MemoryRouter>
    );

    return {
        user,
        fetchMock,
    };
};

// Scope queries to a dashboard section
const region = (name: string) =>
    within(
        screen.getByRole("region", { name })
    );

describe("Dashboard", () => {
    it("loads each content resource once and shows the dashboard sections in order", async () => {
        const { fetchMock } = setup();

        await screen.findByRole("region", {
            name: "Car collection preview",
        });

        // Verify dashboard section order
        const sections = screen.getAllByRole("region").map(
            (section) => section.getAttribute("aria-label")
        );

        expect(sections).toEqual([
            "Content statistics",
            "Recently Updated",
            "Car collection preview",
            "Homepage banners",
            "Brand Stories",
            "Bugatti Live",
            "Quotes",
        ]);

        // Verify each resource is requested exactly once
        expect(
            fetchMock.mock.calls.map(
                ([url]) => String(url)
            ).sort()
        ).toEqual(
            Object.keys(resources).sort()
        );
    });

    it("shows published and draft counts and the active quote total", async () => {
        setup();

        const stats = region("Content statistics");

        await stats.findByText("In rotation");

        for (const name of [
            /Hyper Sports Cars/,
            /Brand Stories/,
            /Live Posts/,
        ]) {
            const card = within(
                stats.getByRole("link", { name })
            );

            card.getByText("2");
            card.getByText("1 published");
            card.getByText("1 draft");
        }

        const quoteCard = within(
            stats.getByRole("link", {
                name: /Quotes/,
            })
        );

        quoteCard.getByText("2");
    });

    it("loads the video on demand and resets playback when switching banners", async () => {
        const play = vi.spyOn(
            HTMLMediaElement.prototype,
            "play"
        ).mockImplementation(
            async function (this: HTMLMediaElement) {
                this.dispatchEvent(new Event("play"));
            }
        );

        const pause = vi.spyOn(
            HTMLMediaElement.prototype,
            "pause"
        ).mockImplementation(
            function (this: HTMLMediaElement) {
                this.dispatchEvent(new Event("pause"));
            }
        );

        vi.spyOn(
            HTMLMediaElement.prototype,
            "paused",
            "get"
        )
            .mockReturnValueOnce(true)
            .mockReturnValueOnce(false);

        const { user } = setup();

        const panel = screen.getByRole("region", {
            name: "Homepage banners",
        });

        const banners = within(panel);

        await banners.findByText(hero.subtitle);

        const video = panel.querySelector("video")!;

        // Video should load only when requested
        expect(
            video.hasAttribute("src")
        ).toBe(false);

        await user.click(
            banners.getByRole("button", {
                name: "Play banner video",
            })
        );

        expect(play).toHaveBeenCalledOnce();

        expect(
            video.getAttribute("src")
        ).toBe(hero.video);

        // Pause video playback
        await user.click(
            banners.getByRole("button", {
                name: "Pause banner video",
            })
        );

        expect(pause).toHaveBeenCalledOnce();

        // Switch to a feature banner
        await user.click(
            banners.getByRole("button", {
                name: "Feature 01",
            })
        );

        banners.getByText("Draft");
        banners.getByText(feature.subtitle);

        expect(video.isConnected).toBe(false);

        expect(
            panel.querySelector("video")?.hasAttribute("src")
        ).toBe(false);
    });

    it("keeps features visible and retries only the failed hero request", async () => {
        const { user, fetchMock } = setup({
            failHeroOnce: true,
        });

        const banners = region("Homepage banners");

        await banners.findByText(feature.subtitle);

        fetchMock.mockClear();

        await user.click(
            await banners.findByRole("button", {
                name: "Retry",
            })
        );

        await banners.findByText(hero.subtitle);

        expect(fetchMock).toHaveBeenCalledOnce();

        expect(
            fetchMock.mock.calls[0][0]
        ).toBe("/api/admin/hero");
    });

    it("links to banner management when there are no banners", async () => {
        setup({
            emptyBanners: true,
        });

        const banners = region("Homepage banners");

        await banners.findByText("No banners yet.");

        expect(
            banners.getByRole("link", {
                name: "Manage Banners",
            }).getAttribute("href")
        ).toBe("/admin/banners");
    });

    it("rotates through quotes and loops without refetching", async () => {
        vi.useFakeTimers();

        await act(async () => {
            setup();
        });

        const panel = region("Quotes");

        // Verify automatic rotation and continuous looping
        for (const quote of [
            quotes[0],
            quotes[1],
            quotes[0],
        ]) {
            for (
                let tick = 0;
                tick < 100 && !panel.queryByText(quote.text);
                tick++
            ) {
                await act(async () => {
                    await vi.advanceTimersByTimeAsync(50);
                });
            }

            panel.getByText(quote.text);
        }

        // Ensure rotation uses the existing quote data
        expect(
            vi.mocked(fetch).mock.calls.filter(
                ([url]) => url === "/api/admin/quotes"
            )
        ).toHaveLength(1);
    });

    it("shows published stories and posts and excludes draft engagement", async () => {
        setup();

        const stories = region("Brand Stories");
        const posts = region("Bugatti Live");

        await stories.findByAltText(story.imageAlt);
        await posts.findByAltText(post.imageAlt);

        expect(
            stories.queryByAltText("Draft story")
        ).toBeNull();

        expect(
            posts.queryByAltText("Draft post")
        ).toBeNull();

        posts.getByText("5.5K likes · 19 comments");
    });

    it("links the five most recently updated records in descending order", async () => {
        setup();

        const recent = region("Recently Updated");

        await waitFor(() => {
            const links = recent.getAllByRole("link").map(
                (link) => link.getAttribute("href")
            );

            expect(links).toEqual([
                "/admin/cars",
                "/admin/quotes",
                "/admin/posts",
                "/admin/brand-stories",
                "/admin/banners",
            ]);
        });

        recent.getByText(hero.title);
    });
});
