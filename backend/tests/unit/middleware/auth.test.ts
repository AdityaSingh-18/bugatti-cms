import {
    afterAll,
    beforeEach,
    describe,
    expect,
    it,
} from "vitest";

import {
    createSession,
} from "../../fixtures/users.js";

import {
    buildMiddlewareApp,
    cookie,
    getSession,
    headers,
} from "../../helpers/middlewareApp.js";

const app = buildMiddlewareApp();

// Reset authentication before each test
beforeEach(() => {
    getSession.mockReset().mockResolvedValue(null);
});

// Close Fastify after all tests
afterAll(async () => {
    await app.close();
});

// CMS authentication and authorization
describe("CMS access", () => {
    it("rejects guests before checking the session", async () => {
        const response = await app.inject({
            url: "/content",
        });

        expect(response.statusCode).toBe(401);

        expect(response.headers["cache-control"]).toBe(
            "private, no-store"
        );

        expect(getSession).not.toHaveBeenCalled();
    });

    it("rejects an expired session", async () => {
        const response = await app.inject({
            url: "/content",
            headers,
        });

        expect(response.statusCode).toBe(401);

        expect(getSession).toHaveBeenCalledOnce();
    });

    it.each([
        [
            "disabled",
            createSession("admin", {
                isActive: false,
            }),
        ],
        [
            "unknown role",
            createSession("visitor"),
        ],
        [
            "temporary password",
            createSession("admin", {
                mustChangePassword: true,
            }),
        ],
    ] as const)(
        "blocks a session with %s",
        async (_, session) => {
            getSession.mockResolvedValue(session);

            const response = await app.inject({
                url: "/content",
                headers,
            });

            expect(response.statusCode).toBe(403);
        }
    );

    // Demo read permissions
    it.each(["GET", "HEAD"] as const)(
        "allows demo %s without an origin",
        async (method) => {
            getSession.mockResolvedValue(
                createSession("demo")
            );

            const response = await app.inject({
                method,
                url: "/content",
                headers: {
                    cookie,
                },
            });

            expect(response.statusCode).toBe(200);
        }
    );

    // Demo write restrictions
    it.each([
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
    ] as const)(
        "blocks demo %s even with the correct origin",
        async (method) => {
            getSession.mockResolvedValue(
                createSession("demo")
            );

            const response = await app.inject({
                method,
                url: "/content",
                headers,
            });

            expect(response.statusCode).toBe(403);
        }
    );

    // Request origin validation
    it.each([
        {
            cookie,
        },
        {
            cookie,
            origin: "https://other.example.test",
        },
    ])(
        "rejects an admin write with a missing or incorrect origin %j",
        async (requestHeaders) => {
            getSession.mockResolvedValue(
                createSession("admin")
            );

            const response = await app.inject({
                method: "POST",
                url: "/content",
                headers: requestHeaders,
            });

            expect(response.statusCode).toBe(403);
        }
    );

    // Administrator write permissions
    it.each(["admin", "super_admin"])(
        "allows writes by %s",
        async (role) => {
            const session = createSession(role);

            getSession.mockResolvedValue(session);

            const response = await app.inject({
                method: "POST",
                url: "/content",
                headers,
            });

            expect(response.statusCode).toBe(200);

            expect(response.headers["cache-control"]).toBe(
                "private, no-store"
            );

            expect(response.json()).toEqual({
                id: session.user.id,
                name: session.user.name,
                email: session.user.email,
                role,
            });

            // Verify authentication cookie forwarding
            expect(
                getSession.mock.calls[0]?.[0].headers.get("cookie")
            ).toBe(cookie);

            // Verify session validation configuration
            expect(getSession).toHaveBeenCalledWith({
                headers: expect.any(Headers),
                query: {
                    disableCookieCache: true,
                    disableRefresh: true,
                },
            });
        }
    );
});

// Super Admin authorization
describe("Administrator management", () => {
    it.each([
        {
            role: "demo",
            status: 403,
        },
        {
            role: "admin",
            status: 403,
        },
        {
            role: "super_admin",
            status: 200,
        },
    ])(
        "returns $status for $role",
        async ({ role, status }) => {
            getSession.mockResolvedValue(
                createSession(role)
            );

            const response = await app.inject({
                url: "/administrators",
                headers,
            });

            expect(response.statusCode).toBe(status);
        }
    );
});
