import {
    describe,
    expect,
    it,
} from "vitest";

import {
    app,
    addMedia,
    bannerInput,
    getPublic,
} from "../../helpers/publicApp.js";

import {
    saveHero,
    createFeature,
} from "../../../src/services/banners.service.js";

import {
    createBrandStory,
} from "../../../src/services/brandStories.service.js";

import {
    createCar,
    updateCarPublication,
} from "../../../src/services/cars.service.js";

import {
    createQuotes,
    reorderQuotes,
} from "../../../src/services/quotes.service.js";

import {
    createLivePost,
    updateLivePostPublication,
} from "../../../src/services/livePosts.service.js";

// Public homepage endpoints
describe("Public homepage", () => {
    it("returns null before a hero is configured", async () => {
        const result = await getPublic("hero");

        expect(result).toEqual({
            success: true,
            data: null,
        });
    });

    // Empty collection responses
    it.each([
        "features",
        "brand-stories",
        "cars",
        "quotes",
        "posts",
    ])(
        "returns an empty collection for %s",
        async (path) => {
            const result = await getPublic(path);

            expect(result).toMatchObject({
                success: true,
                data: [],
                count: 0,
            });
        }
    );

    // Hero Section
    it("returns the public hero fields and media URLs", async () => {
        const input = await bannerInput();

        const { banner } = await saveHero(input);

        const result = await getPublic("hero");

        expect(result).toEqual({
            success: true,
            data: {
                id: banner.id,
                type: "hero",
                video: `/api/media/${input.videoId}`,
                logo: `/api/media/${input.logoId}`,
                logoAlt: input.logoAlt,
                subtitle: input.subtitle,
                buttonText: input.buttonText,
                buttonUrl: input.buttonUrl,
                displayOrder: 0,
            },
        });
    });

    // Feature Sections
    it("excludes the hero and draft features from the feature list", async () => {
        const input = await bannerInput();

        await saveHero(input);

        const first = await createFeature(input);

        await createFeature({
            ...input,
            title: "Draft",
        });

        const result = await getPublic("features");

        expect(result).toMatchObject({
            success: true,
            count: 1,
            data: [
                {
                    id: first.id,
                    type: "feature",
                    displayOrder: 1,
                },
            ],
        });

        expect(result.data[0]).not.toHaveProperty("title");
    });

    // Brand Stories
    it("returns only published stories with public image URLs", async () => {
        const imageId = await addMedia(
            "story.jpg",
            "image/jpeg"
        );

        const input = {
            imageId,
            title: "Our History",
            imageAlt: "Historic Bugatti",
            buttonText: "Explore",
            buttonUrl: null,
        };

        const story = await createBrandStory(input);

        await createBrandStory({
            ...input,
            title: "Draft",
        });

        const result = await getPublic("brand-stories");

        expect(result).toEqual({
            success: true,
            count: 1,
            data: [
                {
                    id: story.id,
                    title: input.title,
                    image: `/api/media/${imageId}`,
                    imageAlt: input.imageAlt,
                    buttonText: input.buttonText,
                    buttonUrl: null,
                    displayOrder: 1,
                },
            ],
        });
    });

    // Cars
    it("hides draft cars and returns public URLs after publication", async () => {
        const imageId = await addMedia(
            "car.jpg",
            "image/jpeg"
        );

        const logoId = await addMedia(
            "car.png",
            "image/png"
        );

        const car = await createCar({
            imageId,
            logoId,
            name: "Bolide",
            imgAlt: "Blue Bolide",
            text: "Track car",
        });

        // Verify draft exclusion
        expect(
            (await getPublic("cars")).data
        ).toEqual([]);

        await updateCarPublication(car.id, true);

        const result = await getPublic("cars");

        expect(result).toMatchObject({
            success: true,
            count: 1,
            data: [
                {
                    id: car.id,
                    name: "Bolide",
                    img: `/api/media/${imageId}`,
                    logo: `/api/media/${logoId}`,
                    video: null,
                },
            ],
        });
    });

    // Quotes
    it("returns quotes in the saved order without admin timestamps", async () => {
        const [a, b] = await createQuotes([
            "First",
            "Second",
        ]);

        await reorderQuotes(
            [b.id, a.id],
            [a.id, b.id]
        );

        const result = await getPublic("quotes");

        expect(result).toEqual({
            success: true,
            count: 2,
            data: [
                {
                    id: b.id,
                    text: "Second",
                    displayOrder: 1,
                },
                {
                    id: a.id,
                    text: "First",
                    displayOrder: 2,
                },
            ],
        });
    });
});

// Live Post pagination
describe("Live Post pagination", () => {
    it("returns six posts, then the last post, and excludes drafts", async () => {
        const imageId = await addMedia(
            "post.jpg",
            "image/jpeg"
        );

        const input = {
            imageId,
            imageAlt: "Post",
            likeCount: 25,
            commentCount: 4,
        };

        const ids: number[] = [];

        // Create seven published posts
        for (let i = 0; i < 7; i++) {
            const post = await createLivePost(input);

            await updateLivePostPublication(
                post.id,
                true
            );

            ids.push(post.id);
        }

        // Create an additional draft
        await createLivePost({
            ...input,
            imageAlt: "Draft",
        });

        // Verify first page
        const first = await getPublic("posts");

        expect(first).toMatchObject({
            success: true,
            count: 6,
            data: ids.slice(0, 6).map((id) => ({
                id,
            })),
            pagination: {
                hasMore: true,
                nextOffset: 6,
            },
        });

        // Verify remaining posts
        const last = await getPublic(
            `posts?offset=${first.pagination.nextOffset}`
        );

        expect(last).toEqual({
            success: true,
            count: 1,
            data: [
                {
                    id: ids[6],
                    image: `/api/media/${imageId}`,
                    imageAlt: "Post",
                    likeCount: 25,
                    commentCount: 4,
                    displayOrder: 7,
                },
            ],
            pagination: {
                hasMore: false,
                nextOffset: null,
            },
        });
    });

    // Invalid pagination parameters
    it.each([
        "-1",
        "1.5",
        "01",
        "abc",
        "2147483648",
    ])(
        "rejects offset %s",
        async (offset) => {
            const response = await app.inject({
                url: `/api/public/posts?offset=${offset}`,
            });

            expect(response.statusCode).toBe(400);

            expect(response.json().success).toBe(false);
        }
    );
});

// API routing
describe("API routing", () => {
    it("serves the health check without authentication", async () => {
        const response = await app.inject({
            url: "/api/health",
        });

        expect(response.statusCode).toBe(200);

        expect(response.json().success).toBe(true);
    });

    it("returns a JSON 404 for unknown endpoints", async () => {
        const response = await app.inject({
            url: "/api/public/unknown",
        });

        expect(response.statusCode).toBe(404);

        expect(response.json()).toEqual({
            success: false,
            message: "API endpoint not found",
        });
    });
});
