import { randomUUID } from "node:crypto";

import Fastify from "fastify";

import {
    afterAll,
    expect,
    vi,
} from "vitest";

// Prevent connections to the production database
vi.mock("@neondatabase/serverless", () => ({}));

// Use the isolated test database
vi.mock("../../src/db/index.js", () => {
    return import("./testDb.js");
});

vi.mock("../../src/db/transaction.js", () => {
    return import("./testDb.js");
});

// Temporary authentication configuration
const config = vi.hoisted(() => ({
    origin: "https://cms.example.test",
    secret: crypto.randomUUID() + crypto.randomUUID(),
}));

// Replace environment configuration
vi.mock("../../src/config/env.js", () => ({
    isProduction: true,

    getRequiredOrigin: () => config.origin,

    getRequiredEnv: (name: string) => {
        if (name === "FRONTEND_URL") {
            return config.origin;
        }

        if (name === "BETTER_AUTH_SECRET") {
            return config.secret;
        }

        throw new Error(`Unexpected setting: ${name}`);
    },
}));

import { db } from "./testDb.js";

import { auth } from "../../src/auth/auth.js";

import { buildApp } from "../../src/buildApp.js";

import {
    account,
    user,
    type UserRole,
} from "../../src/db/schema/index.js";

// Create test application
export const app = buildApp(Fastify());

export const origin = config.origin;

export const password = "Local-test-password-42";

// Close test application
afterAll(async () => {
    await app.close();
});

// Cache the test password hash
let hash: string;

// Create a temporary CMS user
export const seedUser = async (
    role: UserRole,
    isActive = true
) => {
    const id = randomUUID();

    const email = `${role}@example.com`;

    hash ??= await (await auth.$context)
        .password.hash(password);

    await db.insert(user).values({
        id,
        name: "Test User",
        email,
        role,
        isActive,
    });

    await db.insert(account).values({
        id: randomUUID(),
        userId: id,
        accountId: id,
        providerId: "credential",
        password: hash,
    });

    return {
        id,
        email,
    };
};

// Submit login credentials
export const signIn = (
    email: string,
    pass = password
) => {
    return app.inject({
        method: "POST",
        url: "/api/auth/sign-in/email",

        headers: {
            origin,
        },

        payload: {
            email,
            password: pass,
        },
    });
};

// Authenticate and extract session cookies
export const login = async (
    email: string,
    pass = password
) => {
    const response = await signIn(email, pass);

    expect(response.statusCode).toBe(200);

    const cookies = response.headers["set-cookie"] ?? [];

    const values = Array.isArray(cookies)
        ? cookies
        : [cookies];

    const cookie = values
        .map((value) => value.split(";")[0])
        .join("; ");

    expect(cookie).toContain("session_token=");

    return {
        origin,
        cookie,
    };
};

// Create and authenticate a user by role
export const loginAs = async (
    role: UserRole
) => {
    const { email } = await seedUser(role);

    return login(email);
};
