// @vitest-environment jsdom

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cleanup,
    render,
    screen,
    waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { LivePostsSection } from "../../../src/components/public/home/LivePostsSection";

import type { LivePost } from "../../../src/types/livePost";

// Render content without scroll animations
vi.mock("../../../src/components/animations/RevealSection", () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));

// Restore browser globals
afterEach(() => {
    cleanup();

    vi.unstubAllGlobals();
});

// Create public Live Post data
const post = (
    id: number
): LivePost => ({
    id,
    image: "/api/media/" + id,
    imageAlt: "Post " + id,
    likeCount: id === 1 ? 5500 : 100,
    commentCount: id === 1 ? 190 : 20,
    displayOrder: id,
});

// Create a paginated API response
const page = (
    data: LivePost[],
    nextOffset: number | null = null
) => {
    return Response.json({
        success: true,
        data,
        count: data.length,

        pagination: {
            hasMore: nextOffset !== null,
            nextOffset,
        },
    });
};

// Initial collection of six posts
const firstPage = () => {
    return page(
        [1, 2, 3, 4, 5, 6].map(post),
        6
    );
};

// Failed API response
const failure = () => {
    return Response.json(
        {
            success: false,
            message: "Unavailable",
        },
        {
            status: 503,
        }
    );
};

// Render Live Posts with controlled API responses
const setup = (
    ...responses: (Response | Promise<Response>)[]
) => {
    const fetchMock = vi.fn<typeof fetch>();

    for (const response of responses) {
        fetchMock.mockImplementationOnce(
            async () => response
        );
    }

    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();

    render(<LivePostsSection />);

    const urls = () => {
        return fetchMock.mock.calls.map(
            ([url]) => url
        );
    };

    return {
        user,
        urls,
    };
};

// Find pagination controls
const loadMore = () => {
    return screen.findByRole("button", {
        name: "Load more post",
    });
};

const retry = () => {
    return screen.findByRole("button", {
        name: "Try again",
    });
};

// Public Live Posts integration
describe("Bugatti Live", () => {
    it("replaces the loading state with an image and formatted counts", async () => {
        const { urls } = setup(
            page([post(1)])
        );

        // Verify loading placeholder
        screen.getByRole("status", {
            name: "Loading Bugatti Live posts",
        });

        const image = await screen.findByAltText(
            "Post 1"
        );

        expect(
            image.getAttribute("src")
        ).toBe("/api/media/1");

        // Verify formatted engagement
        screen.getByText("5.5K");

        screen.getByText("190");

        expect(
            screen.queryByRole("status")
        ).toBeNull();

        // Hide pagination when no more posts exist
        expect(
            screen.queryByRole("button")
        ).toBeNull();

        expect(urls()).toEqual([
            "/api/public/posts?offset=0",
        ]);
    });

    it("hides the section when there are no published posts", async () => {
        setup(page([]));

        screen.getByRole("status");

        await waitFor(() => {
            expect(
                screen.queryByRole("status")
            ).toBeNull();
        });

        expect(
            screen.queryByText("Bugatti Live")
        ).toBeNull();

        expect(
            screen.queryByRole("alert")
        ).toBeNull();
    });

    it("appends the next page once and removes the final load button", async () => {
        const {
            user,
            urls,
        } = setup(
            firstPage(),

            // Include an overlapping post from the first page
            page([
                post(6),
                post(7),
            ])
        );

        await user.click(
            await loadMore()
        );

        await screen.findByAltText("Post 7");

        // Preserve existing posts and avoid duplicate IDs
        expect(
            screen.getAllByRole("img").map(
                (image) => image.getAttribute("alt")
            )
        ).toEqual([
            "Post 1",
            "Post 2",
            "Post 3",
            "Post 4",
            "Post 5",
            "Post 6",
            "Post 7",
        ]);

        // Hide the button after the final page
        expect(
            screen.queryByRole("button")
        ).toBeNull();

        expect(urls()).toEqual([
            "/api/public/posts?offset=0",
            "/api/public/posts?offset=6",
        ]);
    });

    it("disables loading more while a page is pending", async () => {
        let finish!: (response: Response) => void;

        // Simulate a delayed API response
        const pending = new Promise<Response>((resolve) => {
            finish = resolve;
        });

        const {
            user,
            urls,
        } = setup(
            firstPage(),
            pending
        );

        await user.click(
            await loadMore()
        );

        const loading = await screen.findByRole<HTMLButtonElement>(
            "button",
            {
                name: "Loading...",
            }
        );

        expect(loading.disabled).toBe(true);

        // Prevent a second pagination request
        await user.click(loading);

        expect(urls()).toHaveLength(2);

        // Complete the pending request
        finish(
            page([post(7)])
        );

        await screen.findByAltText("Post 7");
    });

    it("retries the first page after an initial failure", async () => {
        const {
            user,
            urls,
        } = setup(
            failure(),
            page([post(1)])
        );

        const alert = await screen.findByRole("alert");

        expect(alert.textContent).toBe(
            "Unable to load posts."
        );

        await user.click(
            await retry()
        );

        await screen.findByAltText("Post 1");

        expect(
            screen.queryByRole("alert")
        ).toBeNull();

        // Retry the original offset
        expect(urls()).toEqual([
            "/api/public/posts?offset=0",
            "/api/public/posts?offset=0",
        ]);
    });

    it("keeps earlier posts and retries the failed offset", async () => {
        const {
            user,
            urls,
        } = setup(
            firstPage(),
            failure(),
            page([post(7)])
        );

        // Request the second page
        await user.click(
            await loadMore()
        );

        await screen.findByRole("alert");

        // Preserve existing posts after failure
        expect(
            screen.getAllByRole("img")
        ).toHaveLength(6);

        // Retry the failed page
        await user.click(
            await retry()
        );

        await screen.findByAltText("Post 7");

        expect(
            screen.getAllByRole("img")
        ).toHaveLength(7);

        expect(
            screen.queryByRole("alert")
        ).toBeNull();

        // Continue from the previous offset
        expect(urls()).toEqual([
            "/api/public/posts?offset=0",
            "/api/public/posts?offset=6",
            "/api/public/posts?offset=6",
        ]);
    });

    it("rejects a next offset that would repeat the same page", async () => {
        setup(
            page([post(1)], 0)
        );

        // Invalid pagination should display an error
        await screen.findByRole("alert");

        expect(
            screen.queryByRole("img")
        ).toBeNull();

        expect(
            screen.queryByText("Load more post")
        ).toBeNull();
    });
});
