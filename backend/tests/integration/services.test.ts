import {
    describe,
    expect,
    it,
    vi,
} from "vitest";

// Prevent connections to the production database
vi.mock("@neondatabase/serverless", () => ({}));

// Replace database connections with the isolated test database
vi.mock("../../src/db/index.js", () => {
    return import("../helpers/testDB.js");
});

vi.mock("../../src/db/transaction.js", () => {
    return import("../helpers/testDB.ts");
});

import * as quotes from "../../src/services/quotes.service.js";
import * as cars from "../../src/services/cars.service.js";
import * as banners from "../../src/services/banners.service.js";
import * as stories from "../../src/services/brandStories.service.js";
import * as posts from "../../src/services/livePosts.service.js";

import {
    uploadMedia,
} from "../../src/services/mediaUpload.service.js";

import {
    getMediaMetadata,
    getMediaById,
} from "../../src/services/media.service.js";

// Create temporary media records
const upload = (
    fileName: string,
    mimeType: string
) => {
    return uploadMedia({
        fileName,
        mimeType,
        data: Buffer.from(fileName),
    });
};

// Create temporary image
const image = async () => {
    return (await upload("car.jpg", "image/jpeg")).file.id;
};

// Banner input
const bannerInput = async () => ({
    title: "Tourbillon",
    subtitle: "Timeless elegance",
    logoAlt: "Tourbillon logo",
    buttonText: "Discover",
    buttonUrl: null,
    logoId: (await upload("logo.png", "image/png")).file.id,
    videoId: (await upload("hero.mp4", "video/mp4")).file.id,
});

// Car input
const carInput = async () => ({
    name: "Tourbillon",
    text: "Timeless elegance",
    imgAlt: "Blue Tourbillon",
    imageId: await image(),
    logoId: (await upload("logo.png", "image/png")).file.id,
});

// Brand Story input
const storyInput = async () => ({
    title: "Our History",
    imageAlt: "Archive",
    imageId: await image(),
    buttonText: "Discover",
    buttonUrl: null,
});

// Live Post input
const postInput = async () => ({
    imageId: await image(),
    imageAlt: "Tourbillon",
    likeCount: 25,
    commentCount: 4,
});

// Quote management
describe("Quotes", () => {
    it("requires two initial quotes and one at a time after setup", async () => {
        await expect(
            quotes.createQuotes(["A"])
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        await quotes.createQuotes(["A", "B"]);

        await expect(
            quotes.createQuotes(["C", "D"])
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        const rows = await quotes.createQuotes(["C"]);

        expect(
            rows.map((quote) => quote.text)
        ).toEqual(["A", "B", "C"]);
    });

    it("prevents deletion below the minimum and preserves the collection", async () => {
        const [first] = await quotes.createQuotes([
            "A",
            "B",
        ]);

        await expect(
            quotes.deleteQuote(first.id)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        expect(
            await quotes.getPublicQuoteList()
        ).toHaveLength(2);
    });

    it("rejects stale reorders and closes gaps after deletion", async () => {
        await quotes.createQuotes(["A", "B"]);

        const rows = await quotes.createQuotes(["C"]);

        const ids = rows.map((quote) => quote.id);

        await quotes.reorderQuotes(
            [...ids].reverse(),
            ids
        );

        await expect(
            quotes.reorderQuotes(ids, ids)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        await quotes.deleteQuote(ids[1]);

        const saved = await quotes.getPublicQuoteList();

        expect(
            saved.map((quote) => [
                quote.text,
                quote.displayOrder,
            ])
        ).toEqual([
            ["C", 1],
            ["A", 2],
        ]);
    });
});

// Car and media management
describe("Cars and media", () => {
    it("reuses identical bytes uploaded under a different filename", async () => {
        const id = await image();

        const copy = await uploadMedia({
            fileName: "copy.jpg",
            mimeType: "image/jpeg",
            data: Buffer.from("car.jpg"),
        });

        expect(copy).toMatchObject({
            isDuplicate: true,
            file: {
                id,
            },
        });
    });

    it("preserves the exact bytes of an uploaded file", async () => {
        const data = Buffer.from([
            0,
            128,
            255,
            92,
        ]);

        const { file } = await uploadMedia({
            fileName: "test.png",
            mimeType: "image/png",
            data,
        });

        const saved = await getMediaById(
            file.id,
            "admin"
        );

        expect(saved?.data).toEqual(data);
    });

    it("restricts unlinked and draft media until publication", async () => {
        const input = await carInput();

        const id = input.imageId;

        // Unlinked media
        expect(
            await getMediaMetadata(id, "demo")
        ).toBeNull();

        expect(
            await getMediaMetadata(id, "admin")
        ).toMatchObject({
            id,
        });

        // Draft car
        const car = await cars.createCar(input);

        expect(car.isPublished).toBe(false);

        expect(
            await getMediaMetadata(id, "demo")
        ).toMatchObject({
            id,
        });

        expect(
            await getMediaMetadata(id, "public")
        ).toBeNull();

        // Published car
        await cars.updateCarPublication(car.id, true);

        expect(
            await getMediaMetadata(id, "public")
        ).toMatchObject({
            id,
        });

        // Unpublished car
        await cars.updateCarPublication(car.id, false);

        expect(
            await getMediaMetadata(id, "public")
        ).toBeNull();
    });

    it("rejects an image used as a video", async () => {
        const input = await carInput();

        await expect(
            cars.createCar({
                ...input,
                videoId: input.imageId,
            })
        ).rejects.toMatchObject({
            statusCode: 400,
        });

        expect(
            await cars.getCars("admin")
        ).toHaveLength(0);
    });

    it("keeps an omitted video and removes it only on explicit null", async () => {
        const input = await carInput();

        const { file } = await upload(
            "car.mp4",
            "video/mp4"
        );

        const car = await cars.createCar({
            ...input,
            videoId: file.id,
        });

        const kept = await cars.updateCar(
            car.id,
            {
                ...input,
                text: "New text",
            }
        );

        expect(kept.video).toBe(
            `/api/admin/media/${file.id}`
        );

        const cleared = await cars.updateCar(
            car.id,
            {
                ...input,
                videoId: null,
            }
        );

        expect(cleared.video).toBeNull();
    });

    it("persists car reordering and renumbers after deletion", async () => {
        const input = await carInput();

        const a = await cars.createCar(input);

        const b = await cars.createCar({
            ...input,
            name: "Bolide",
        });

        const original = [a.id, b.id];

        await cars.reorderCars(
            [b.id, a.id],
            original
        );

        await expect(
            cars.reorderCars(original, original)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        const saved = await cars.getCars("admin");

        expect(
            saved.map((car) => car.id)
        ).toEqual([b.id, a.id]);

        await cars.deleteCar(b.id);

        expect(
            await cars.getCars("admin")
        ).toMatchObject([
            {
                id: a.id,
                displayOrder: 1,
            },
        ]);
    });
});

// Hero and Feature Section management
describe("Banners", () => {
    it("updates the existing hero and keeps it in position zero", async () => {
        const input = await bannerInput();

        const first = await banners.saveHero(input);

        const edit = await banners.saveHero({
            ...input,
            subtitle: "Updated",
        });

        expect(first.created).toBe(true);
        expect(edit.created).toBe(false);

        expect(
            await banners.getHero("public")
        ).toMatchObject({
            id: first.banner.id,
            displayOrder: 0,
            subtitle: "Updated",
        });
    });

    it("protects the last published feature even when a draft exists", async () => {
        const input = await bannerInput();

        const first = await banners.createFeature(input);

        const draft = await banners.duplicateFeature(
            first.id
        );

        expect(draft).toMatchObject({
            isPublished: false,
            displayOrder: 2,
        });

        await expect(
            banners.deleteFeature(first.id)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        await expect(
            banners.updateFeaturePublication(
                first.id,
                false
            )
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        expect(
            await banners.getFeatures("public")
        ).toMatchObject([
            {
                id: first.id,
            },
        ]);
    });

    it("counts drafts toward the three-feature limit", async () => {
        const input = await bannerInput();

        const first = await banners.createFeature(input);

        await banners.duplicateFeature(first.id);
        await banners.duplicateFeature(first.id);

        await expect(
            banners.createFeature(input)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        expect(
            await banners.getFeatures("admin")
        ).toHaveLength(3);
    });

    it("swaps feature positions without a unique constraint conflict", async () => {
        const input = await bannerInput();

        const a = await banners.createFeature(input);
        const b = await banners.createFeature(input);

        await banners.reorderFeatures(
            [b.id, a.id],
            [a.id, b.id]
        );

        expect(
            await banners.getFeatures("admin")
        ).toMatchObject([
            {
                id: b.id,
                displayOrder: 1,
            },
            {
                id: a.id,
                displayOrder: 2,
            },
        ]);
    });
});

// Brand Story management
describe("Brand Stories", () => {
    it("protects the last published story", async () => {
        const first = await stories.createBrandStory(
            await storyInput()
        );

        await expect(
            stories.deleteBrandStory(first.id)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        await expect(
            stories.setStoryPublished(first.id, false)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        expect(
            await stories.getBrandStories("public")
        ).toMatchObject([
            {
                id: first.id,
            },
        ]);
    });

    it("swaps published stories and closes gaps after unpublishing", async () => {
        const a = await stories.createBrandStory(
            await storyInput()
        );

        const b = await stories.duplicateBrandStory(a.id);

        await stories.setStoryPublished(b.id, true);

        await stories.reorderBrandStories(
            [b.id, a.id],
            [a.id, b.id]
        );

        const ordered = await stories.getBrandStories(
            "public"
        );

        expect(
            ordered.map((story) => story.id)
        ).toEqual([b.id, a.id]);

        await stories.setStoryPublished(b.id, false);

        expect(
            await stories.getBrandStories("public")
        ).toMatchObject([
            {
                id: a.id,
                displayOrder: 1,
            },
        ]);
    });

    it("permits a fourth draft but only three published stories", async () => {
        const first = await stories.createBrandStory(
            await storyInput()
        );

        for (let i = 0; i < 2; i++) {
            const copy = await stories.duplicateBrandStory(
                first.id
            );

            await stories.setStoryPublished(copy.id, true);
        }

        const draft = await stories.duplicateBrandStory(
            first.id
        );

        expect(draft).toMatchObject({
            isPublished: false,
            displayOrder: null,
        });

        await expect(
            stories.setStoryPublished(draft.id, true)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        expect(
            await stories.getBrandStories("public")
        ).toHaveLength(3);

        expect(
            await stories.getBrandStories("admin")
        ).toHaveLength(4);
    });
});

// Live Post management
describe("Live Posts", () => {
    it("keeps drafts private and protects the last published post", async () => {
        const input = await postInput();

        const first = await posts.createLivePost(input);
        const draft = await posts.createLivePost(input);

        expect(draft).toMatchObject({
            isPublished: false,
            displayOrder: null,
        });

        await expect(
            posts.deleteLivePost(first.id)
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        await expect(
            posts.updateLivePostPublication(
                first.id,
                false
            )
        ).rejects.toMatchObject({
            statusCode: 409,
        });

        const page = await posts.getPublicLivePostList(0);

        expect(page.items).toMatchObject([
            {
                id: first.id,
            },
        ]);
    });

    it("reorders published posts and closes gaps after unpublishing", async () => {
        const input = await postInput();

        const a = await posts.createLivePost(input);
        const b = await posts.createLivePost(input);

        await posts.updateLivePostPublication(
            b.id,
            true
        );

        await posts.reorderLivePosts(
            [b.id, a.id],
            [a.id, b.id]
        );

        const page = await posts.getPublicLivePostList(0);

        expect(
            page.items.map((post) => post.id)
        ).toEqual([b.id, a.id]);

        await posts.updateLivePostPublication(
            b.id,
            false
        );

        const updated = await posts.getPublicLivePostList(0);

        expect(updated.items).toMatchObject([
            {
                id: a.id,
                displayOrder: 1,
            },
        ]);
    });
});
