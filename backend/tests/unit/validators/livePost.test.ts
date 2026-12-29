import {
    describe,
    expect,
    it,
} from "vitest";

import {
    LivePostError,
    parseCreateLivePost,
    parseLivePostId,
    parseLivePostOrder,
    parseLivePostPublication,
    parseUpdateLivePost,
} from "../../../src/validators/livePost.validator.js";

// Live Post content validation
describe("Live Post content", () => {
    const post = {
        imageId: 1,
        imageAlt: "Blue Tourbillon",
    };

    it("trims alt text and defaults engagement counts to zero", () => {
        const result = parseCreateLivePost({
            ...post,
            imageAlt: " Blue Tourbillon ",
        });

        expect(result).toEqual({
            ...post,
            likeCount: 0,
            commentCount: 0,
        });
    });

    it.each([
        { imageId: 0 },
        { imageAlt: " " },
        { imageAlt: "a".repeat(256) },
        { likeCount: -1 },
        { likeCount: "28K" },
        { commentCount: 1.5 },
        { commentCount: 2147483648 },
        { isPublished: true },
    ])(
        "rejects invalid post fields %j",
        (fields) => {
            expect(() => {
                parseCreateLivePost({
                    ...post,
                    ...fields,
                });
            }).toThrow(LivePostError);
        }
    );

    it("updates only the supplied count, including zero", () => {
        const result = parseUpdateLivePost({
            likeCount: 0,
        });

        expect(result).toStrictEqual({
            likeCount: 0,
        });
    });

    it("rejects empty updates", () => {
        expect(() => {
            parseUpdateLivePost({});
        }).toThrow(LivePostError);
    });
});

// Live Post action validation
describe("Live Post actions", () => {
    it("parses a positive ID and rejects leading zeros", () => {
        expect(parseLivePostId("12")).toBe(12);

        expect(() => {
            parseLivePostId("012");
        }).toThrow(LivePostError);
    });

    it("requires a boolean publication status", () => {
        const result = parseLivePostPublication({
            isPublished: false,
        });

        expect(result).toBe(false);

        expect(() => {
            parseLivePostPublication({
                isPublished: "false",
            });
        }).toThrow(LivePostError);
    });

    const previousIds = [1, 2, 3];

    it("accepts a new order of the same posts", () => {
        const input = {
            previousIds,
            postIds: [3, 1, 2],
        };

        const result = parseLivePostOrder(input);

        expect(result).toEqual(input);
    });

    it.each([
        { postIds: [] },
        { postIds: [1, 1, 3] },
        { postIds: [1, 2] },
        { postIds: [1, 2, 4] },
    ])(
        "rejects invalid order %j",
        ({ postIds }) => {
            expect(() => {
                parseLivePostOrder({
                    previousIds,
                    postIds,
                });
            }).toThrow(LivePostError);
        }
    );
});
