// @vitest-environment jsdom

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cleanup,
    render,
    screen,
    waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
    useInView,
    useReducedMotion,
} from "framer-motion";

import { Home } from "../../../src/pages/Home";

import { CarCard } from "../../../src/components/public/home/CarCard";

import type { Car } from "../../../src/types/car";

// Exclude static homepage sections
vi.mock("../../../src/components/public/Footer", () => ({
    Footer: () => null,
}));

vi.mock("../../../src/components/public/home/SurMesureSection", () => ({
    SurMesureSection: () => null,
}));

// Render content without scroll animations
vi.mock("../../../src/components/animations/RevealSection", () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));

// Control viewport visibility and motion preferences
vi.mock("framer-motion", () => ({
    useInView: vi.fn(() => true),
    useReducedMotion: vi.fn(() => false),
}));

// Display the supplied quotes without animation delays
vi.mock("react-simple-typewriter", () => ({
    Typewriter: ({ words }: { words: string[] }) => words.join(" | "),
}));

// Reset rendered components and browser mocks
afterEach(() => {
    cleanup();

    vi.restoreAllMocks();
    vi.resetAllMocks();
    vi.unstubAllGlobals();
});

// Hero Section data
const hero = {
    id: 1,
    type: "hero",
    displayOrder: 0,
    video: "/api/media/1",
    logo: "/api/media/2",
    logoAlt: "Veyron logo",
    subtitle: "Honoring the Veyron",
    buttonText: "Discover Veyron",
    buttonUrl: "/veyron",
};

// Feature Section data
const feature = {
    id: 8,
    type: "feature",
    displayOrder: 1,
    video: "/api/media/3",
    logo: "/api/media/4",
    logoAlt: "Solitaire logo",
    subtitle: "Rooted in tradition",
    buttonText: "Explore Solitaire",
    buttonUrl: null,
};

// Brand Story data
const story = {
    id: 1,
    displayOrder: 1,
    title: "Our History",
    image: "/api/media/5",
    imageAlt: "Factory archive",
    buttonText: "Read our story",
    buttonUrl: "/history",
};

// Car collection data
const car: Car = {
    id: 1,
    displayOrder: 1,
    isPublished: true,
    name: "Tourbillon",
    img: "/api/media/6",
    imgAlt: "Blue Tourbillon",
    logo: "/api/media/7",
    video: "/api/media/8",
    text: "Timeless elegance",
};

// Public homepage API responses
const content = {
    hero,

    features: [feature],

    "brand-stories": [story],

    quotes: [
        {
            id: 9,
            displayOrder: 1,
            text: "Born from speed",
        },
        {
            id: 3,
            displayOrder: 2,
            text: "Driven by perfection",
        },
    ],

    cars: [car],

    "posts?offset=0": [],
};

type Section = keyof typeof content;

// Render homepage with controlled public API responses
const setup = (
    failOnce?: Section,
    overrides: Partial<Record<Section, unknown>> = {}
) => {
    const data: Record<string, unknown> = {
        ...content,
        ...overrides,
    };

    const urls: string[] = [];

    // Match requests by URL because sections load independently
    const fetchMock = vi.fn<typeof fetch>(async (url) => {
        const path = String(url);

        const key = Object.keys(data).find(
            (name) => path === "/api/public/" + name
        );

        if (!key) {
            throw new Error("Unexpected request: " + path);
        }

        const first = !urls.includes(path);

        urls.push(path);

        // Simulate an initial API failure
        if (key === failOnce && first) {
            return Response.json(
                {
                    success: false,
                    message: "Unavailable",
                },
                {
                    status: 503,
                }
            );
        }

        return Response.json({
            success: true,
            data: data[key],

            ...(key === "posts?offset=0" && {
                pagination: {
                    hasMore: false,
                    nextOffset: null,
                },
            }),
        });
    });

    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();

    const view = render(<Home />);

    return {
        user,
        urls,
        fetchMock,
        ...view,
    };
};

// Public homepage integration
describe("Homepage", () => {
    it("loads all six public resources and displays CMS content", async () => {
        const {
            container,
            urls,
        } = setup();

        // Verify initial loading states
        screen.getByLabelText("Loading hero section");

        screen.getByLabelText("Loading feature sections");

        screen.getByLabelText("Loading Brand Stories");

        screen.getByLabelText("Loading cars");

        // Verify CMS content
        await screen.findByText(hero.subtitle);

        screen.getByText(feature.subtitle);

        screen.getByText(
            "Born from speed | Driven by perfection"
        );

        screen.getByText(car.text);

        screen.getByRole("heading", {
            name: story.title,
        });

        // Verify media sources
        expect(
            screen.getByAltText(hero.logoAlt)
                .getAttribute("src")
        ).toBe(hero.logo);

        expect(
            screen.getByAltText(story.imageAlt)
                .getAttribute("src")
        ).toBe(story.image);

        expect(
            screen.getByAltText(car.imgAlt)
                .getAttribute("src")
        ).toBe(car.img);

        // Verify CTA destinations
        expect(
            screen.getByRole("link", {
                name: hero.buttonText,
            }).getAttribute("href")
        ).toBe(hero.buttonUrl);

        expect(
            screen.getByRole("link", {
                name: story.buttonText,
            }).getAttribute("href")
        ).toBe(story.buttonUrl);

        // Render a button when no URL is configured
        screen.getByRole("button", {
            name: feature.buttonText,
        });

        // Verify video loading behavior
        const videos = Array.from(
            container.querySelectorAll("video"),
            (video) => video.getAttribute("src")
        );

        expect(videos).toEqual([
            hero.video,
            feature.video,
            null,
        ]);

        // Verify all public API requests
        expect(
            urls.slice().sort()
        ).toEqual(
            Object.keys(content)
                .map((key) => "/api/public/" + key)
                .sort()
        );
    });

    it("keeps navigation and hides empty sections", async () => {
        setup(undefined, {
            hero: null,
            features: [],
            cars: [],
            quotes: [],
            "brand-stories": [],
        });

        // Wait for initial requests to complete
        await waitFor(() => {
            expect(
                screen.queryByLabelText("Loading hero section")
            ).toBeNull();

            expect(
                screen.queryByLabelText("Loading feature sections")
            ).toBeNull();

            expect(
                screen.queryAllByRole("status")
            ).toHaveLength(0);
        });

        // Keep navigation available
        screen.getByRole("navigation");

        // Hide empty CMS sections
        expect(
            screen.queryAllByRole("heading")
        ).toHaveLength(0);

        expect(
            screen.queryByRole("alert")
        ).toBeNull();

        expect(
            screen.queryByText(
                /try again|retry loading quotes/i
            )
        ).toBeNull();
    });

    // Independent API failure and retry behavior
    it.each([
        ["hero", hero.subtitle],
        ["features", feature.subtitle],
        ["brand-stories", story.title],
        ["quotes", "Born from speed | Driven by perfection"],
        ["cars", car.text],
    ] as const)(
        "retries only the failed %s request",
        async (section, text) => {
            const {
                user,
                urls,
            } = setup(section);

            const retry = await screen.findByRole(
                "button",
                {
                    name: /try again|retry loading quotes/i,
                }
            );

            // Failed content should remain unavailable
            expect(
                screen.queryByText(text)
            ).toBeNull();

            // Other homepage content should still render
            screen.getByText(
                section === "cars"
                    ? hero.subtitle
                    : car.text
            );

            // Retry the failed section
            await user.click(retry);

            await screen.findByText(text);

            // Only the failed endpoint should be requested again
            expect(urls).toHaveLength(7);

            expect(
                urls.at(-1)
            ).toBe("/api/public/" + section);

            expect(
                screen.queryByRole("button", {
                    name: /try again|retry loading quotes/i,
                })
            ).toBeNull();
        }
    );

    it("preserves feature order and defers offscreen video sources", async () => {
        // Simulate features outside the loading threshold
        vi.mocked(useInView).mockReturnValue(false);

        const second = {
            ...feature,
            id: 3,
            displayOrder: 2,
            subtitle: "A new chapter",
            logoAlt: "Divo logo",
        };

        const { container } = setup(undefined, {
            features: [feature, second],
        });

        await screen.findByText(second.subtitle);

        // Preserve feature ordering from the API
        const logos = screen.getAllByAltText(
            /Solitaire logo|Divo logo/
        );

        expect(
            logos.map((image) => image.getAttribute("alt"))
        ).toEqual([
            "Solitaire logo",
            "Divo logo",
        ]);

        // Only the hero video should have an active source
        const sources = container.querySelectorAll(
            "video[src]"
        );

        expect(sources).toHaveLength(1);

        expect(
            sources[0].getAttribute("src")
        ).toBe(hero.video);
    });

    it("cancels pending requests when leaving the homepage", () => {
        const {
            fetchMock,
            unmount,
        } = setup();

        const signals = fetchMock.mock.calls.map(
            ([, options]) => options?.signal
        );

        expect(signals).toHaveLength(6);

        // Simulate navigating away
        unmount();

        for (const signal of signals) {
            expect(signal?.aborted).toBe(true);
        }
    });
});

// Car card video interactions
describe("Car previews", () => {
    it("loads video on mouse hover and pauses on leave", async () => {
        const play = vi
            .spyOn(HTMLMediaElement.prototype, "play")
            .mockResolvedValue(undefined);

        const pause = vi
            .spyOn(HTMLMediaElement.prototype, "pause")
            .mockImplementation(() => {});

        const user = userEvent.setup();

        const { container } = render(
            <CarCard car={car} />
        );

        const image = screen.getByAltText(car.imgAlt);

        const video = container.querySelector("video");

        // Avoid downloading the video initially
        expect(
            video?.getAttribute("src")
        ).toBeNull();

        // Load video when hovering
        await user.hover(image);

        expect(
            video?.getAttribute("src")
        ).toBe(car.video);

        expect(play).toHaveBeenCalledOnce();

        // Pause video when leaving
        await user.unhover(image);

        expect(pause).toHaveBeenCalledOnce();
    });

    it("keeps the image without video when reduced motion is enabled", () => {
        vi.mocked(useReducedMotion).mockReturnValue(true);

        const { container } = render(
            <CarCard car={car} />
        );

        screen.getByAltText(car.imgAlt);

        expect(
            container.querySelector("video")
        ).toBeNull();
    });
});
