import {
    describe,
    expect,
    it,
} from "vitest";

import {
    validateBanner,
} from "../../../src/validators/banner.validator.js";

const content = {
    title: "Tourbillon",
    subtitle: "Timeless elegance",
    logoAlt: "Tourbillon logo",
    buttonText: "Discover",
};

const banner = {
    ...content,
    videoId: 1,
    logoId: 2,
};

// Banner validation
describe("Banner validation", () => {
    it.each([
        "/cars",
        "#features",
        "https://example.com/cars",
    ])(
        "accepts and trims the destination %s",
        (buttonUrl) => {
            const result = validateBanner(
                {
                    ...banner,
                    buttonUrl: ` ${buttonUrl} `,
                },
                "create"
            );

            expect(result).toEqual({
                success: true,
                data: {
                    ...banner,
                    buttonUrl,
                },
            });
        }
    );

    it.each([
        "http://example.com",
        "//example.com",
        "https://user@example.com",
        "#",
        "/two words",
    ])(
        "rejects the destination %s",
        (buttonUrl) => {
            const result = validateBanner(
                {
                    ...banner,
                    buttonUrl,
                },
                "create"
            );

            expect(result.success).toBe(false);
        }
    );

    it.each(["videoId", "logoId"])(
        "requires %s on creation",
        (field) => {
            const input = {
                ...banner,
                [field]: undefined,
            };

            const result = validateBanner(input, "create");

            expect(result.success).toBe(false);
        }
    );

    it("requires distinct video and logo IDs", () => {
        const input = {
            ...banner,
            logoId: banner.videoId,
        };

        const result = validateBanner(input, "create");

        expect(result.success).toBe(false);
    });

    it("allows a text update without replacing either media file", () => {
        const result = validateBanner(
            {
                ...content,
                buttonUrl: " ",
            },
            "update"
        );

        expect(result).toStrictEqual({
            success: true,
            data: {
                ...content,
                buttonUrl: null,
            },
        });
    });
});
