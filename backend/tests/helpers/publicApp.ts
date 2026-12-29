import Fastify from "fastify";

import {
    afterAll,
    vi,
} from "vitest";

// Prevent production database connections
vi.mock("@neondatabase/serverless", () => ({}));

// Use isolated PostgreSQL database
vi.mock("../../src/db/index.js", () => {
    return import("./testDb.js");
});

vi.mock("../../src/db/transaction.js", () => {
    return import("./testDb.js");
});

// Isolate authentication dependencies
vi.mock("../../src/auth/auth.js", () => ({
    auth: {},
}));

// Provide temporary environment configuration
vi.mock("../../src/config/env.js", () => ({
    getRequiredEnv: () => "https://cms.example.test",
    getRequiredOrigin: () => "https://cms.example.test",
}));

import { buildApp } from "../../src/buildApp.js";

import {
    uploadMedia,
} from "../../src/services/mediaUpload.service.js";

// Initialize Fastify with actual application routes
export const app = buildApp(Fastify());

// Close application after testing
afterAll(async () => {
    await app.close();
});

// Retrieve public API responses
export const getPublic = async (
    path: string
) => {
    const response = await app.inject({
        url: `/api/public/${path}`,
    });

    if (response.statusCode !== 200) {
        throw new Error(
            `GET ${path} returned ${response.statusCode}: ${response.body}`
        );
    }

    return response.json();
};

// Create temporary media records
export const addMedia = async (
    fileName: string,
    mimeType: string,
    data = Buffer.from(fileName)
) => {
    const { file } = await uploadMedia({
        fileName,
        mimeType,
        data,
    });

    return file.id;
};

// Sample binary content for video response testing
export const video = Buffer.from([
    0,
    1,
    2,
    3,
    128,
    200,
    254,
    255,
]);

// Sample SVG logo
export const logo = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg"><circle r="5"/></svg>'
);

// Create temporary banner input
export const bannerInput = async () => ({
    title: "Internal title",
    subtitle: "Discover the Tourbillon",
    logoAlt: "Tourbillon logo",
    buttonText: "Discover",
    buttonUrl: "/cars",

    videoId: await addMedia(
        "hero.mp4",
        "video/mp4",
        video
    ),

    logoId: await addMedia(
        "logo.svg",
        "image/svg+xml",
        logo
    ),
});
