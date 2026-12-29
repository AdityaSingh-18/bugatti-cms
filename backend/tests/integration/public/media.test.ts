import {
    beforeEach,
    describe,
    expect,
    it,
} from "vitest";

import {
    app,
    addMedia,
    bannerInput,
    logo,
    video,
} from "../../helpers/publicApp.js";

import {
    saveHero,
} from "../../../src/services/banners.service.js";

import {
    createCar,
    updateCarPublication,
} from "../../../src/services/cars.service.js";

// Public media permissions
describe("Public media access", () => {
    // Invalid media IDs
    it.each([
        "0",
        "-1",
        "01",
        "abc",
        "2147483648",
    ])(
        "rejects invalid media ID %s",
        async (id) => {
            const response = await app.inject({
                url: `/api/media/${id}`,
            });

            expect(response.statusCode).toBe(400);

            expect(response.json().success).toBe(false);
        }
    );

    it("returns 404 for missing and unlinked media", async () => {
        const id = await addMedia(
            "unused.jpg",
            "image/jpeg"
        );

        for (const mediaId of [id, id + 1]) {
            const response = await app.inject({
                url: `/api/media/${mediaId}`,
            });

            expect(response.statusCode).toBe(404);

            expect(
                response.headers["cache-control"]
            ).toBe("no-store");

            expect(response.json().success).toBe(false);
        }
    });

    it("checks publication before serving bytes or revalidating a cache", async () => {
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
            name: "Divo",
            imgAlt: "Divo",
            text: "Coachbuilding",
        });

        const url = `/api/media/${imageId}`;

        // Draft media must remain inaccessible to public requests
        expect(
            (await app.inject({ url })).statusCode
        ).toBe(404);

        await updateCarPublication(car.id, true);

        const published = await app.inject({
            url,
        });

        expect(published.statusCode).toBe(200);

        expect(published.headers.etag).toBeDefined();

        // Unpublish the car
        await updateCarPublication(car.id, false);

        // Verify conditional requests
        const cached = await app.inject({
            url,
            headers: {
                "if-none-match": String(
                    published.headers.etag
                ),
            },
        });

        // Verify partial content requests
        const range = await app.inject({
            url,
            headers: {
                range: "bytes=0-1",
            },
        });

        expect(cached.statusCode).toBe(404);

        expect(range.statusCode).toBe(404);

        // Verify metadata requests
        const metadata = await app.inject({
            method: "HEAD",
            url,
        });

        expect(metadata.statusCode).toBe(404);
    });
});

// Published media delivery
describe("Published banner media", () => {
    let url: string;
    let logoUrl: string;

    // Create a published Hero Section before each test
    beforeEach(async () => {
        const input = await bannerInput();

        await saveHero(input);

        url = `/api/media/${input.videoId}`;

        logoUrl = `/api/media/${input.logoId}`;
    });

    // Full media response
    it("serves the original video bytes with cache and security headers", async () => {
        const response = await app.inject({
            url,
        });

        expect(response.statusCode).toBe(200);

        expect(response.rawPayload).toEqual(video);

        expect(response.headers).toMatchObject({
            "content-type": "video/mp4",
            "content-length": String(video.length),
            "accept-ranges": "bytes",
            "cache-control": "public, max-age=300, must-revalidate",
            "x-content-type-options": "nosniff",
        });

        expect(response.headers.etag).toMatch(
            /^"[a-f0-9]{64}"$/
        );
    });

    // HEAD requests
    it("returns the full file length and no body for HEAD", async () => {
        for (const [path, bytes] of [
            [url, video],
            [logoUrl, logo],
        ] as const) {
            const response = await app.inject({
                method: "HEAD",
                url: path,
            });

            expect(response.statusCode).toBe(200);

            expect(
                response.headers["content-length"]
            ).toBe(String(bytes.length));

            expect(response.rawPayload).toHaveLength(0);
        }
    });

    // Browser cache validation
    it("returns 304 for matching validators and 200 for stale ones", async () => {
        const original = await app.inject({
            url,
        });

        const etag = String(original.headers.etag);

        for (const value of [
            etag,
            `W/${etag}`,
            `"old", ${etag}`,
            "*",
        ]) {
            const response = await app.inject({
                url,
                headers: {
                    "if-none-match": value,
                },
            });

            expect(response.statusCode).toBe(304);

            expect(response.headers.etag).toBe(etag);

            expect(response.rawPayload).toHaveLength(0);
        }

        const stale = await app.inject({
            url,
            headers: {
                "if-none-match": '"old"',
            },
        });

        expect(stale.statusCode).toBe(200);

        expect(stale.rawPayload).toEqual(video);
    });

    // Valid byte ranges
    it.each([
        {
            range: "bytes=0-0",
            start: 0,
            end: 0,
        },
        {
            range: "bytes=2-5",
            start: 2,
            end: 5,
        },
        {
            range: "bytes=4-",
            start: 4,
            end: 7,
        },
        {
            range: "bytes=-3",
            start: 5,
            end: 7,
        },
        {
            range: "bytes=6-99",
            start: 6,
            end: 7,
        },
    ])(
        "serves $range with inclusive bounds",
        async ({ range, start, end }) => {
            const response = await app.inject({
                url,
                headers: {
                    range,
                },
            });

            expect(response.statusCode).toBe(206);

            expect(
                response.headers["content-range"]
            ).toBe(
                `bytes ${start}-${end}/${video.length}`
            );

            expect(
                response.headers["content-length"]
            ).toBe(
                String(end - start + 1)
            );

            expect(response.rawPayload).toEqual(
                video.subarray(start, end + 1)
            );
        }
    );

    // Unsatisfiable byte ranges
    it.each([
        "bytes=8-",
        "bytes=-0",
    ])(
        "returns 416 for %s",
        async (range) => {
            const response = await app.inject({
                url,
                headers: {
                    range,
                },
            });

            expect(response.statusCode).toBe(416);

            expect(
                response.headers["content-range"]
            ).toBe(
                `bytes */${video.length}`
            );

            expect(response.rawPayload).toHaveLength(0);
        }
    );

    // Unsupported range formats
    it.each([
        "bytes=invalid",
        "bytes=0-1,4-5",
    ])(
        "falls back to the full video for %s",
        async (range) => {
            const response = await app.inject({
                url,
                headers: {
                    range,
                },
            });

            expect(response.statusCode).toBe(200);

            expect(
                response.headers["content-range"]
            ).toBeUndefined();

            expect(response.rawPayload).toEqual(video);
        }
    );

    // Conditional range requests
    it("honors If-Range only when the current ETag matches", async () => {
        const original = await app.inject({
            url,
        });

        const range = "bytes=0-2";

        const current = await app.inject({
            url,
            headers: {
                range,
                "if-range": String(original.headers.etag),
            },
        });

        const stale = await app.inject({
            url,
            headers: {
                range,
                "if-range": '"old"',
            },
        });

        expect(current.statusCode).toBe(206);

        expect(current.rawPayload).toEqual(
            video.subarray(0, 3)
        );

        expect(stale.statusCode).toBe(200);

        expect(stale.rawPayload).toEqual(video);
    });

    // SVG security headers
    it("serves SVG logos in full with document restrictions", async () => {
        const response = await app.inject({
            url: logoUrl,
            headers: {
                range: "bytes=0-2",
            },
        });

        expect(response.statusCode).toBe(200);

        expect(response.rawPayload).toEqual(logo);

        expect(
            response.headers["content-type"]
        ).toBe("image/svg+xml; charset=utf-8");

        expect(
            response.headers["content-disposition"]
        ).toBe("inline");

        expect(
            response.headers["accept-ranges"]
        ).toBeUndefined();

        const policy =
            response.headers["content-security-policy"];

        expect(policy).toContain("default-src 'none'");
        expect(policy).toContain("script-src 'none'");
        expect(policy).toContain("sandbox");
    });
});
