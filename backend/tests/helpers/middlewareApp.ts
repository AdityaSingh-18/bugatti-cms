import Fastify from "fastify";

import { vi } from "vitest";

import type {
    createSession,
} from "../fixtures/users.js";

import {
    requireAdminAccess,
    requireSuperAdmin,
} from "../../src/middleware/auth.middleware.js";

import {
    requireAccountAccess,
    requireCompletedPasswordSetup,
} from "../../src/middleware/account.middleware.js";

type Session = ReturnType<typeof createSession>;

// Initialize authentication mocks
const mocks = vi.hoisted(() => ({
    origin: "https://cms.example.test",

    getSession: vi.fn<
        (input: { headers: Headers }) => Promise<Session | null>
    >(),
}));

// Mock Better Auth session retrieval
vi.mock("../../src/auth/auth.js", () => ({
    auth: {
        api: {
            getSession: mocks.getSession,
        },
    },
}));

// Mock environment configuration
vi.mock("../../src/config/env.js", () => ({
    getRequiredEnv: (name: string) => {
        if (name === "FRONTEND_URL") {
            return mocks.origin;
        }

        throw new Error(
            `Unexpected environment variable: ${name}`
        );
    },
}));

// Shared authentication test utilities
export const getSession = mocks.getSession;

export const cookie = "session=test-only";

export const headers = {
    cookie,
    origin: mocks.origin,
};

// Build isolated middleware testing application
export const buildMiddlewareApp = () => {
    const app = Fastify();

    // Admin middleware
    app.register(async (admin) => {
        admin.decorateRequest("authUser", null);

        admin.addHook(
            "onRequest",
            requireAdminAccess
        );

        // Content management test route
        admin.route({
            method: [
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
            ],
            url: "/content",
            handler: async (request) => request.authUser,
        });

        // Super Admin test route
        admin.get(
            "/administrators",
            {
                onRequest: requireSuperAdmin,
            },
            async (request) => request.authUser
        );
    });

    // Account middleware
    app.register(async (account) => {
        account.decorateRequest("accountUser", null);

        account.addHook(
            "onRequest",
            requireAccountAccess
        );

        // Profile update test route
        account.patch(
            "/profile",
            {
                preHandler: requireCompletedPasswordSetup,
            },
            async (request) => request.accountUser
        );

        // Password replacement test route
        account.post(
            "/change-password",
            async (request) => request.accountUser
        );
    });

    return app;
};
