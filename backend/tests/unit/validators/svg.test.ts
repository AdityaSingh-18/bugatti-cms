import { Buffer } from "node:buffer";

import {
    describe,
    expect,
    it,
} from "vitest";

import {
    MAX_SVG_SIZE,
    validateSvg,
} from "../../../src/validators/svg.validator.js";

// Create an SVG document
const svg = (content: string) => {
    return Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg">${content}</svg>`
    );
};

const circle = '<circle cx="5" cy="5" r="4" />';

// SVG upload validation
describe("SVG uploads", () => {
    it("accepts a drawing with a local gradient", () => {
        const logo = svg(`
            <defs>
                <linearGradient id="paint">
                    <stop offset="0" stop-color="#fff" />
                </linearGradient>
            </defs>

            <rect
                width="10"
                height="10"
                fill="url(#paint)"
            />
        `);

        expect(validateSvg(logo)).toBe(true);
    });

    it.each([
        {
            reason: "no drawing",
            content: "<title>Logo</title>",
        },
        {
            reason: "malformed XML",
            content: "<g>" + circle,
        },
        {
            reason: "script element",
            content: circle + "<script/>",
        },
        {
            reason: "event attribute",
            content: '<circle onload="" />',
        },
        {
            reason: "external paint",
            content: '<rect fill="url(https://example.com/paint)" />',
        },
    ])(
        "rejects $reason",
        ({ content }) => {
            expect(validateSvg(svg(content))).toBe(false);
        }
    );

    it("rejects a document type declaration", () => {
        const data = Buffer.concat([
            Buffer.from("<!DOCTYPE svg>"),
            svg(circle),
        ]);

        expect(validateSvg(data)).toBe(false);
    });

    it("enforces the upload size limit in bytes", () => {
        const padding = MAX_SVG_SIZE - svg(circle).length;

        const content = circle + " ".repeat(padding);

        expect(validateSvg(svg(content))).toBe(true);

        expect(
            validateSvg(svg(content + " "))
        ).toBe(false);
    });

    it("limits nesting to 40 levels including the root and drawing", () => {
        const nested = (count: number) => {
            return svg(
                "<g>".repeat(count) +
                circle +
                "</g>".repeat(count)
            );
        };

        expect(validateSvg(nested(38))).toBe(true);
        expect(validateSvg(nested(39))).toBe(false);
    });
});
