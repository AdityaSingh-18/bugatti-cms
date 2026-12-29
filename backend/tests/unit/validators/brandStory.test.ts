import {
    describe,
    expect,
    it,
} from "vitest";

import {
    validateBrandStory,
} from "../../../src/validators/brandStory.validator.js";

const story = {
    title: "Our History",
    imageId: 1,
    imageAlt: "Historic Bugatti",
    buttonText: "Learn More",
};

// Brand Story validation
describe("Brand Story validation", () => {
    it("trims text and defaults a missing link to null", () => {
        const result = validateBrandStory({
            ...story,
            title: " Our History ",
            buttonText: " Learn More ",
        });

        expect(result).toEqual({
            valid: true,
            data: {
                ...story,
                buttonUrl: null,
            },
        });
    });

    it.each([
        "/history",
        "#heritage",
        "https://example.com/history",
    ])(
        "accepts the destination %s",
        (buttonUrl) => {
            const result = validateBrandStory({
                ...story,
                buttonUrl,
            });

            expect(result.valid).toBe(true);
        }
    );

    it.each([
        { imageId: 0 },
        { imageAlt: " " },
        { buttonUrl: "//example.com" },
        { buttonUrl: "http://example.com" },
        { isPublished: true },
        { displayOrder: 1 },
    ])(
        "rejects invalid story fields %j",
        (fields) => {
            const result = validateBrandStory({
                ...story,
                ...fields,
            });

            expect(result.valid).toBe(false);
        }
    );

    it.each([
        {
            field: "title",
            limit: 150,
        },
        {
            field: "imageAlt",
            limit: 300,
        },
        {
            field: "buttonText",
            limit: 80,
        },
    ])(
        "enforces the $limit character limit for $field",
        ({ field, limit }) => {
            const value = "a".repeat(limit);

            const validResult = validateBrandStory({
                ...story,
                [field]: value,
            });

            const invalidResult = validateBrandStory({
                ...story,
                [field]: value + "a",
            });

            expect(validResult.valid).toBe(true);
            expect(invalidResult.valid).toBe(false);
        }
    );
});
