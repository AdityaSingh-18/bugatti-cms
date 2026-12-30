import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    api,
    AUTH_RECHECK_EVENT,
} from "../../src/lib/api";

// Replace network requests with controlled responses
const mockResponse = (
    response: Response
) => {
    const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValue(response);

    vi.stubGlobal("fetch", fetchMock);

    return fetchMock;
};

// Restore original browser globals
afterEach(() => {
    vi.unstubAllGlobals();
});

// Shared API client
describe("API client", () => {
    it("requests JSON and preserves Live Post pagination", async () => {
        const body = {
            success: true,
            data: [
                {
                    id: 7,
                },
            ],
            count: 1,
            pagination: {
                hasMore: false,
                nextOffset: null,
            },
        };

        const fetchMock = mockResponse(
            Response.json(body)
        );

        const result = await api(
            "/public/posts?offset=6"
        );

        const [url, options] = fetchMock.mock.calls[0];

        expect(url).toBe(
            "/api/public/posts?offset=6"
        );

        expect(
            new Headers(options?.headers).get("Accept")
        ).toBe("application/json");

        expect(result).toEqual(body);
    });

    it("preserves custom headers, method and request body", async () => {
        const fetchMock = mockResponse(
            Response.json({
                success: true,
                data: null,
            })
        );

        const body = JSON.stringify({
            text: "Updated quote",
        });

        await api("/admin/quotes/1", {
            method: "PATCH",

            headers: {
                Accept: "*/*",
                "Content-Type": "application/json",
            },

            body,
        });

        const [url, options] = fetchMock.mock.calls[0];

        const headers = new Headers(options?.headers);

        expect(url).toBe("/api/admin/quotes/1");

        expect(options).toMatchObject({
            method: "PATCH",
            body,
        });

        expect(
            headers.get("Accept")
        ).toBe("*/*");

        expect(
            headers.get("Content-Type")
        ).toBe("application/json");
    });

    it("keeps the server's validation message and status", async () => {
        mockResponse(
            Response.json(
                {
                    success: false,
                    message: "Invalid quote.",
                },
                {
                    status: 400,
                }
            )
        );

        await expect(
            api("/admin/quotes")
        ).rejects.toMatchObject({
            name: "ApiError",
            message: "Invalid quote.",
            status: 400,
        });
    });

    it("handles an HTML error page without exposing markup", async () => {
        mockResponse(
            new Response("<html>Unavailable</html>", {
                status: 502,

                headers: {
                    "Content-Type": "text/html",
                },
            })
        );

        await expect(
            api("/public/cars")
        ).rejects.toMatchObject({
            name: "ApiError",
            status: 502,
            message: "The server returned an unexpected response.",
        });
    });

    // Authentication recheck behavior
    it.each([
        ["/admin/cars", 401, 1],
        ["/admin/quotes", 403, 1],
        ["/account/profile", 401, 1],
        ["/account/change-password", 403, 1],
        ["/auth/sign-in/email", 401, 0],
        ["/public/posts", 403, 0],
        ["/admin/cars", 500, 0],
    ] as const)(
        "checks session events for %s returning %i",
        async (url, status, count) => {
            const target = new EventTarget();

            const onRecheck = vi.fn();

            target.addEventListener(
                AUTH_RECHECK_EVENT,
                onRecheck
            );

            vi.stubGlobal("window", target);

            mockResponse(
                Response.json(
                    {
                        success: false,
                        message: "Request failed.",
                    },
                    {
                        status,
                    }
                )
            );

            await expect(
                api(url)
            ).rejects.toMatchObject({
                name: "ApiError",
                status,
            });

            expect(
                onRecheck
            ).toHaveBeenCalledTimes(count);
        }
    );
});
