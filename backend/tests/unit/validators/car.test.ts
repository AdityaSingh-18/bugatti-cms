import {
    describe,
    expect,
    it,
} from "vitest";

import {
    validateCar,
} from "../../../src/validators/car.validator.js";

const details = {
    name: "Bugatti Tourbillon",
    text: "Timeless elegance",
    imgAlt: "Blue Tourbillon",
};

const car = {
    ...details,
    imageId: 1,
    logoId: 2,
};

// Car creation validation
describe("Car creation", () => {
    it("normalizes the model name and retains the media IDs", () => {
        const result = validateCar(
            {
                ...car,
                name: "  Bugatti   Tourbillon  ",
                videoId: 3,
            },
            "create"
        );

        expect(result).toEqual({
            success: true,
            data: {
                ...car,
                videoId: 3,
            },
        });
    });

    it.each(["imageId", "logoId"])(
        "requires %s",
        (field) => {
            const result = validateCar(
                {
                    ...car,
                    [field]: undefined,
                },
                "create"
            );

            expect(result.success).toBe(false);
        }
    );

    it.each([0, -1, 1.5, 2147483648])(
        "rejects video ID %s",
        (videoId) => {
            const result = validateCar(
                {
                    ...car,
                    videoId,
                },
                "create"
            );

            expect(result.success).toBe(false);
        }
    );
});

// Car update validation
describe("Car updates", () => {
    it("leaves omitted media fields absent", () => {
        const result = validateCar(
            details,
            "update"
        );

        expect(result).toStrictEqual({
            success: true,
            data: details,
        });
    });

    it("preserves an explicit request to remove the video", () => {
        const input = {
            ...details,
            videoId: null,
        };

        const result = validateCar(
            input,
            "update"
        );

        expect(result).toStrictEqual({
            success: true,
            data: input,
        });
    });
});
