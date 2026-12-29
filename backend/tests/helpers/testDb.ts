import { fileURLToPath } from "node:url";

import {
    PGlite,
    types,
} from "@electric-sql/pglite";

import {
    sql as query,
    type SQL,
} from "drizzle-orm";

import { drizzle } from "drizzle-orm/pglite";

import { migrate } from "drizzle-orm/pglite/migrator";

import {
    afterAll,
    beforeAll,
    beforeEach,
} from "vitest";

// Create an isolated in-memory PostgreSQL database
const client = new PGlite("memory://", {
    // Media schema already encodes binary data as PostgreSQL hex
    serializers: {
        [types.BYTEA]: String,
    },
});

// Initialize Drizzle
export const db = drizzle(client);

// Provide database transaction support
export const withTransaction = db.transaction.bind(db);

// Support the Neon SQL batch interface used by the car service
export const sql = Object.assign(query.bind(null), {
    transaction: (queries: SQL[]) => {
        return db.transaction(async (tx) => {
            const results = [];

            for (const statement of queries) {
                const result = await tx.execute(statement);

                results.push(result.rows);
            }

            return results;
        });
    },
});

// Apply existing database migrations
beforeAll(async () => {
    await migrate(db, {
        migrationsFolder: fileURLToPath(
            new URL("../../drizzle/", import.meta.url)
        ),
    });
}, 30000);

// Reset temporary content and authentication tables
beforeEach(async () => {
    await client.exec(`
        TRUNCATE
            cars,
            banner,
            brand_stories,
            live_posts,
            quotes,
            media,
            "session",
            "account",
            "user",
            verification,
            rate_limit
        RESTART IDENTITY
    `);
});

// Close the temporary database
afterAll(async () => {
    await client.close();
});
