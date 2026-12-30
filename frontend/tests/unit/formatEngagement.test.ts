import {
    describe,
    expect,
    it,
} from "vitest";

import {
    formatEngagement,
} from "../../src/lib/formatEngagement";

// Live Post engagement formatting
describe("Live Post engagement", () => {
    it.each([
        [0, "0"],
        [190, "190"],
        [999, "999"],
        [1000, "1K"],
        [5500, "5.5K"],
        [28420, "28.4K"],
        [185000, "185K"],
        [1250000, "1.3M"],
    ] as const)(
        "formats %i as %s",
        (value, expected) => {
            expect(
                formatEngagement(value)
            ).toBe(expected);
        }
    );
});
