import {
    describe,
    expect,
    it,
} from "vitest";

import {
    parseCreateQuotes,
    parseEditQuote,
    parseQuoteOrder,
    QuoteError,
} from "../../../src/validators/quote.validator.js";

// Quote creation validation
describe("Quote creation", () => {
    it("accepts and trims the initial pair", () => {
        const result = parseCreateQuotes({
            texts: [
                "  Born from speed ",
                " Driven by perfection  ",
            ],
        });

        expect(result).toEqual([
            "Born from speed",
            "Driven by perfection",
        ]);
    });

    it("rejects more than two quotes in one request", () => {
        expect(() => {
            parseCreateQuotes({
                texts: [
                    "One",
                    "Two",
                    "Three",
                ],
            });
        }).toThrow(QuoteError);
    });
});

// Quote editing validation
describe("Quote editing", () => {
    it("counts Unicode code points at the 60-character boundary", () => {
        const text = "a".repeat(59) + "🚗";

        const result = parseEditQuote({
            text,
        });

        expect(result).toBe(text);
    });

    it.each([
        "   ",
        "First\nSecond",
        "a".repeat(61),
    ])(
        "rejects invalid quote text %j",
        (text) => {
            expect(() => {
                parseEditQuote({
                    text,
                });
            }).toThrow(QuoteError);
        }
    );
});

// Quote reordering validation
describe("Quote reordering", () => {
    const previousIds = [1, 2, 3];

    it("accepts a permutation of the original IDs", () => {
        const input = {
            previousIds,
            quoteIds: [3, 1, 2],
        };

        const result = parseQuoteOrder(input);

        expect(result).toEqual(input);
    });

    it.each([
        {
            reason: "duplicate",
            quoteIds: [1, 1, 3],
        },
        {
            reason: "missing",
            quoteIds: [1, 2],
        },
        {
            reason: "unrelated",
            quoteIds: [1, 2, 4],
        },
    ])(
        "rejects $reason IDs",
        ({ quoteIds }) => {
            expect(() => {
                parseQuoteOrder({
                    previousIds,
                    quoteIds,
                });
            }).toThrow(QuoteError);
        }
    );
});
