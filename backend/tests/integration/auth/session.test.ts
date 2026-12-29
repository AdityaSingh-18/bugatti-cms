import {
    describe,
    expect,
    it,
} from "vitest";

import {
    app,
    loginAs,
    password,
    seedUser,
    signIn,
} from "../../helpers/authApp.js";

import { db } from "../../helpers/testDb.js";

import {
    session,
} from "../../../src/db/schema/index.js";

const sessionUrl = "/api/auth/get-session";

// Authentication and session management
describe("Authentication", () => {
    it("returns null for a guest", async () => {
        const response = await app.inject({
            url: sessionUrl,
        });

        expect(response.statusCode).toBe(200);

        expect(response.json()).toEqual({
            success: true,
            data: null,
        });
    });

    it("requires a trusted sign-in origin", async () => {
        const response = await app.inject({
            method: "POST",
            url: "/api/auth/sign-in/email",

            headers: {
                origin: "https://other.example.test",
            },

            payload: {
                email: "admin@example.com",
                password,
            },
        });

        expect(response.statusCode).toBe(403);

        expect(
            response.headers["set-cookie"]
        ).toBeUndefined();
    });

    it("gives the same error for a bad password and a disabled user", async () => {
        const active = await seedUser("admin");

        const disabled = await seedUser("demo", false);

        const wrong = await signIn(
            active.email,
            "Incorrect-test-password"
        );

        const denied = await signIn(disabled.email);

        expect(wrong.statusCode).toBe(401);
        expect(denied.statusCode).toBe(401);

        expect(denied.json()).toEqual(wrong.json());

        expect(
            denied.headers["set-cookie"]
        ).toBeUndefined();
    });

    it("issues a secure cookie without returning a token in JSON", async () => {
        const { email } = await seedUser("admin");

        const response = await signIn(email);

        expect(response.statusCode).toBe(200);

        expect(response.json()).toEqual({
            success: true,
            data: null,
            message: "Signed in successfully.",
        });

        expect(
            response.headers["cache-control"]
        ).toBe("private, no-store");

        const cookies = String(
            response.headers["set-cookie"]
        );

        expect(cookies).toContain("HttpOnly");
        expect(cookies).toMatch(/;\s*Secure(?:;|$)/i);
        expect(cookies).toContain("SameSite=Lax");
    });

    it.each([
        {
            role: "demo",
            hours: 2,
        },
        {
            role: "admin",
            hours: 168,
        },
        {
            role: "super_admin",
            hours: 168,
        },
    ] as const)(
        "restores the $role session for $hours hours",
        async ({ role, hours }) => {
            const headers = await loginAs(role);

            const response = await app.inject({
                url: sessionUrl,
                headers,
            });

            expect(response.statusCode).toBe(200);

            const {
                user,
                session,
            } = response.json().data;

            expect(user.role).toBe(role);

            expect(session).not.toHaveProperty("token");

            expect(user).not.toHaveProperty("password");

            const remaining =
                Date.parse(session.expiresAt) - Date.now();

            expect(
                Math.abs(remaining - hours * 3600000)
            ).toBeLessThan(30000);
        }
    );

    it("rejects a cookie after its database session expires", async () => {
        const headers = await loginAs("admin");

        // Expire the temporary session
        await db.update(session).set({
            expiresAt: new Date(Date.now() - 1000),
        });

        const result = await app.inject({
            url: sessionUrl,
            headers,
        });

        expect(result.json()).toEqual({
            success: true,
            data: null,
        });

        const protectedRoute = await app.inject({
            url: "/api/admin/cars",
            headers,
        });

        expect(protectedRoute.statusCode).toBe(401);
    });

    it("invalidates the original cookie on logout", async () => {
        const headers = await loginAs("admin");

        const logout = await app.inject({
            method: "POST",
            url: "/api/auth/sign-out",
            headers,
            payload: {},
        });

        expect(logout.statusCode).toBe(200);

        const session = await app.inject({
            url: sessionUrl,
            headers,
        });

        expect(session.json().data).toBeNull();

        const protectedRoute = await app.inject({
            url: "/api/admin/cars",
            headers,
        });

        expect(protectedRoute.statusCode).toBe(401);
    });
});
