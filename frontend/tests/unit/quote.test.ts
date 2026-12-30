import {
    describe,
    expect,
    it,
} from "vitest";

import {
    MAX_QUOTE_LENGTH,
    normalizeQuote,
    quoteLength,
} from "../../src/types/quote";

// Quote normalization and character counting
describe("Quote text", () => {
    it("trims the ends and preserves internal spacing", () => {
        const text = "  Born  from speed  ";

        expect(
            normalizeQuote(text)
        ).toBe("Born  from speed");
    });

    it("normalizes combining accents before counting", () => {
        const text = "  Cafe\u0301  ";

        expect(
            normalizeQuote(text)
        ).toBe("Café");

        expect(
            quoteLength(text)
        ).toBe(4);
    });

    it("counts whitespace-only input as empty", () => {
        expect(
            quoteLength("  \t  ")
        ).toBe(0);
    });

    it("counts a single emoji as one code point at the limit", () => {
        const text = "a".repeat(59) + "🚗";

        expect(MAX_QUOTE_LENGTH).toBe(60);

        expect(
            quoteLength(text)
        ).toBe(MAX_QUOTE_LENGTH);

        expect(
            quoteLength(text + "!")
        ).toBeGreaterThan(MAX_QUOTE_LENGTH);
    });
});
