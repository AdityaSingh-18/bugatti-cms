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

const profile = {
    method: "PATCH",
    url: "/profile",
} as const;

const password = {
    method: "POST",
    url: "/change-password",
} as const;

// Reset authentication before each test
beforeEach(() => {
    getSession.mockReset().mockResolvedValue(null);
});

// Close Fastify after all tests
afterAll(async () => {
    await app.close();
});

// Account authentication and authorization
describe("Account access", () => {
    it("rejects a missing cookie before checking the session", async () => {
        const response = await app.inject({
            ...profile,
            headers: {
                origin: headers.origin,
            },
        });

        expect(response.statusCode).toBe(401);

        expect(getSession).not.toHaveBeenCalled();
    });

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
        "checks the origin before loading a session %j",
        async (requestHeaders) => {
            const response = await app.inject({
                ...password,
                headers: requestHeaders,
            });

            expect(response.statusCode).toBe(403);

            expect(getSession).not.toHaveBeenCalled();
        }
    );

    it("rejects a missing or expired session", async () => {
        const response = await app.inject({
            ...profile,
            headers,
        });

        expect(response.statusCode).toBe(401);

        expect(getSession).toHaveBeenCalledOnce();
    });

    // Restricted account operations
    it.each([
        [
            "demo",
            createSession("demo"),
        ],
        [
            "unknown role",
            createSession("visitor"),
        ],
        [
            "disabled",
            createSession("admin", {
                isActive: false,
            }),
        ],
        [
            "incomplete",
            createSession("admin", {
                mustChangePassword: null,
            }),
        ],
    ] as const)(
        "blocks both account actions for %s",
        async (_, session) => {
            getSession.mockResolvedValue(session);

            for (const route of [profile, password]) {
                const response = await app.inject({
                    ...route,
                    headers,
                });

                expect(response.statusCode).toBe(403);

                expect(response.headers["cache-control"]).toBe(
                    "private, no-store"
                );
            }
        }
    );

    // Profile modification permissions
    it.each(["admin", "super_admin"])(
        "allows profile edits for %s",
        async (role) => {
            const session = createSession(role);

            getSession.mockResolvedValue(session);

            const response = await app.inject({
                ...profile,
                headers,
            });

            expect(response.statusCode).toBe(200);

            expect(response.json()).toEqual({
                id: session.user.id,
                sessionId: session.session.id,
                role,
                mustChangePassword: false,
            });
        }
    );

    // Temporary password replacement
    it.each(["admin", "super_admin"])(
        "allows %s to replace a temporary password while profile editing is blocked",
        async (role) => {
            getSession.mockResolvedValue(
                createSession(role, {
                    mustChangePassword: true,
                })
            );

            const edit = await app.inject({
                ...profile,
                headers,
            });

            const change = await app.inject({
                ...password,
                headers,
            });

            expect(edit.statusCode).toBe(403);

            expect(change.statusCode).toBe(200);

            expect(change.json().mustChangePassword).toBe(true);
        }
    );
});
