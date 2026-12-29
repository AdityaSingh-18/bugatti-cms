import {
    describe,
    expect,
    it,
} from "vitest";

import {
    app,
    login,
    loginAs,
    seedUser,
    signIn,
} from "../../helpers/authApp.js";

import {
    uploadMedia,
} from "../../../src/services/mediaUpload.service.js";

// CMS endpoints
const sections = [
    "hero",
    "features",
    "brand-stories",
    "cars",
    "quotes",
    "posts",
];

const admins = "/api/admin/administrators";
const quotes = "/api/admin/quotes";
const profile = "/api/account/profile";
const change = "/api/account/change-password";

// Temporary administrator details
const editor = {
    name: "Test Editor",
    email: "editor@example.com",
};

type Session = Awaited<ReturnType<typeof login>>;

// Send authenticated API requests
const request = async (
    headers: Session,
    method: "GET" | "POST" | "PATCH" | "DELETE" | "PUT",
    url: string,
    status: number,
    payload?: object
) => {
    const response = await app.inject({
        method,
        url,
        headers,
        payload,
    });

    expect(
        response.statusCode,
        `${method} ${url}`
    ).toBe(status);

    const body = response.json();

    expect(body.success).toBe(status < 400);

    return body.data;
};

// CMS access restrictions
describe("CMS access", () => {
    it.each([
        ...sections,
        "administrators",
        "media/1",
    ])(
        "requires login for %s",
        async (section) => {
            const result = await app.inject({
                url: `/api/admin/${section}`,
            });

            expect(result.statusCode).toBe(401);
        }
    );

    it("allows demo reads and blocks content and account changes", async () => {
        const demo = await loginAs("demo");

        // Allow content retrieval
        for (const section of sections) {
            await request(
                demo,
                "GET",
                `/api/admin/${section}`,
                200
            );
        }

        // Prevent content creation
        await request(demo, "POST", quotes, 403, {
            texts: ["One", "Two"],
        });

        // Prevent media uploads
        await request(
            demo,
            "POST",
            "/api/admin/media",
            403,
            {}
        );

        // Prevent profile changes
        await request(demo, "PATCH", profile, 403, {
            name: "Changed",
        });

        // Prevent password changes
        await request(demo, "POST", change, 403, {});

        // Verify no content was created
        expect(
            await request(demo, "GET", quotes, 200)
        ).toEqual([]);
    });

    it.each(["demo", "admin"] as const)(
        "blocks administrator management for %s",
        async (role) => {
            const headers = await loginAs(role);

            await request(headers, "GET", admins, 403);

            await request(
                headers,
                "POST",
                admins,
                403,
                editor
            );
        }
    );
});

// Create temporary media records
const mediaId = async (
    fileName: string,
    mimeType: string
) => {
    const { file } = await uploadMedia({
        fileName,
        mimeType,
        data: Buffer.from(fileName),
    });

    return file.id;
};

// Create banner input
const banner = async () => ({
    title: "Tourbillon",
    subtitle: "Timeless elegance",
    logoAlt: "Tourbillon logo",
    buttonText: "Discover",
    buttonUrl: null,
    logoId: await mediaId("logo.png", "image/png"),
    videoId: await mediaId("hero.mp4", "video/mp4"),
});

// CMS content management
describe("CMS operations", () => {
    it("updates the existing hero without creating another one", async () => {
        const admin = await loginAs("admin");

        const input = await banner();

        const url = "/api/admin/hero";

        const first = await request(
            admin,
            "PUT",
            url,
            201,
            input
        );

        await request(admin, "PUT", url, 200, {
            ...input,
            subtitle: "Updated",
        });

        expect(
            await request(admin, "GET", url, 200)
        ).toMatchObject({
            id: first.id,
            subtitle: "Updated",
        });
    });

    it.each([
        ["features", "featureIds"],
        ["brand-stories", "storyIds"],
        ["posts", "postIds"],
    ] as const)(
        "publishes, reorders and removes a duplicate in %s",
        async (section, key) => {
            const admin = await loginAs("admin");

            const url = `/api/admin/${section}`;

            const image = async () => ({
                imageId: await mediaId(
                    "car.png",
                    "image/png"
                ),
                imageAlt: "Blue Tourbillon",
            });

            const inputs = {
                features: banner,

                "brand-stories": async () => ({
                    ...await image(),
                    title: "History",
                    buttonText: "More",
                    buttonUrl: null,
                }),

                posts: async () => ({
                    ...await image(),
                    likeCount: 25,
                    commentCount: 4,
                }),
            };

            const input = await inputs[section]();

            // Create initial content
            const first = await request(
                admin,
                "POST",
                url,
                201,
                input
            );

            // Duplicate existing content
            await request(
                admin,
                "POST",
                `${url}/${first.id}/duplicate`,
                201,
                {}
            );

            const list = await request(
                admin,
                "GET",
                url,
                200
            );

            expect(list).toMatchObject([
                {
                    isPublished: true,
                },
                {
                    isPublished: false,
                },
            ]);

            const copy = list[1].id;

            // Update duplicate
            await request(
                admin,
                "PATCH",
                `${url}/${copy}`,
                200,
                input
            );

            // Publish duplicate
            await request(
                admin,
                "PATCH",
                `${url}/${copy}/publish`,
                200,
                {
                    isPublished: true,
                }
            );

            // Change display order
            await request(
                admin,
                "PATCH",
                `${url}/reorder`,
                200,
                {
                    previousIds: [first.id, copy],
                    [key]: [copy, first.id],
                }
            );

            // Verify public display order
            const result = await app.inject({
                url: `/api/public/${section}`,
            });

            expect(result.statusCode).toBe(200);

            expect(result.json().data).toMatchObject([
                {
                    id: copy,
                },
                {
                    id: first.id,
                },
            ]);

            // Delete duplicate
            await request(
                admin,
                "DELETE",
                `${url}/${copy}`,
                200
            );

            // Protect last published item
            await request(
                admin,
                "DELETE",
                `${url}/${first.id}`,
                409
            );

            expect(
                await request(admin, "GET", url, 200)
            ).toMatchObject([
                {
                    id: first.id,
                },
            ]);
        }
    );

    it("edits and reorders quotes and keeps at least two", async () => {
        const admin = await loginAs("admin");

        const [a, b] = await request(
            admin,
            "POST",
            quotes,
            201,
            {
                texts: ["One", "Two"],
            }
        );

        // Protect minimum quote count
        await request(
            admin,
            "DELETE",
            `${quotes}/${a.id}`,
            409
        );

        // Update quote
        await request(
            admin,
            "PATCH",
            `${quotes}/${b.id}`,
            200,
            {
                text: "Updated",
            }
        );

        // Reorder quotes
        await request(
            admin,
            "PATCH",
            `${quotes}/reorder`,
            200,
            {
                previousIds: [a.id, b.id],
                quoteIds: [b.id, a.id],
            }
        );

        const list = await request(
            admin,
            "GET",
            quotes,
            200
        );

        expect(list).toMatchObject([
            {
                text: "Updated",
            },
            {
                text: "One",
            },
        ]);
    });

    it("deduplicates uploads and restricts unlinked media", async () => {
        const admin = await loginAs("admin");

        const demo = await loginAs("demo");

        const payload = Buffer.from(
            '<svg xmlns="http://www.w3.org/2000/svg"><circle r="5"/></svg>'
        );

        const upload = () => app.inject({
            method: "POST",
            url: "/api/admin/media",

            headers: {
                ...admin,
                "content-type": "application/octet-stream",
                "x-file-name": "logo.svg",
            },

            payload,
        });

        // Upload new media
        const first = await upload();

        expect(first.statusCode).toBe(201);

        const { id, url } = first.json().data;

        // Upload identical media
        const second = await upload();

        expect(second.statusCode).toBe(200);

        expect(second.json().data).toMatchObject({
            id,
            isDuplicate: true,
        });

        // Verify original binary content
        const image = await app.inject({
            url,
            headers: admin,
        });

        expect(image.statusCode).toBe(200);

        expect(image.rawPayload).toEqual(payload);

        expect(
            image.headers["cache-control"]
        ).toBe("private, no-store");

        // Restrict unlinked media for demo users
        await request(demo, "GET", url, 404);
    });

    it("publishes a draft car to the public listing", async () => {
        const admin = await loginAs("admin");

        const imageId = await mediaId(
            "car.png",
            "image/png"
        );

        const car = await request(
            admin,
            "POST",
            "/api/admin/cars",
            201,
            {
                name: "Tourbillon",
                text: "Timeless elegance",
                imgAlt: "Blue Tourbillon",
                imageId,
                logoId: imageId,
            }
        );

        const listing = async () => {
            const response = await app.inject({
                url: "/api/public/cars",
            });

            return response.json().data;
        };

        // Verify draft visibility
        expect(car.isPublished).toBe(false);

        expect(await listing()).toEqual([]);

        // Publish car
        await request(
            admin,
            "PATCH",
            `/api/admin/cars/${car.id}/publish`,
            200,
            {
                isPublished: true,
            }
        );

        // Verify public visibility
        expect(await listing()).toMatchObject([
            {
                id: car.id,
                name: "Tourbillon",
            },
        ]);
    });
});

// Administrator management
describe("Administrator accounts", () => {
    it("prevents creation of a second super admin", async () => {
        const owner = await loginAs("super_admin");

        await request(owner, "POST", admins, 400, {
            ...editor,
            role: "super_admin",
        });

        expect(
            await request(owner, "GET", admins, 200)
        ).toEqual([]);
    });

    it("requires a permanent password and a fresh login before editing", async () => {
        const owner = await loginAs("super_admin");

        // Create administrator
        const created = await request(
            owner,
            "POST",
            admins,
            201,
            editor
        );

        expect(created.administrator).toMatchObject({
            email: editor.email,
            role: "admin",
            mustChangePassword: true,
        });

        // Login using temporary password
        const temp = await login(
            editor.email,
            created.temporaryPassword
        );

        // Restrict CMS access
        await request(temp, "GET", quotes, 403);

        await request(temp, "PATCH", profile, 403, {
            name: "Updated",
        });

        // Replace temporary password
        const newPassword = "Different-password-42";

        const result = await request(
            temp,
            "POST",
            change,
            200,
            {
                currentPassword: created.temporaryPassword,
                newPassword,
            }
        );

        expect(result).toMatchObject({
            passwordChanged: true,
            requiresSignIn: true,
        });

        // Verify previous session was revoked
        await request(temp, "GET", quotes, 401);

        // Login using the new password
        const admin = await login(
            editor.email,
            newPassword
        );

        await request(admin, "GET", quotes, 200);

        // Update profile
        const updated = await request(
            admin,
            "PATCH",
            profile,
            200,
            {
                name: "Updated",
            }
        );

        expect(updated.name).toBe("Updated");
    });

    it("revokes sessions on suspension and permits reactivation", async () => {
        const owner = await loginAs("super_admin");

        const { id, email } = await seedUser("admin");

        const admin = await login(email);

        const url = `${admins}/${id}/status`;

        // Suspend administrator
        const result = await request(
            owner,
            "PATCH",
            url,
            200,
            {
                isActive: false,
            }
        );

        expect(result.revokedSessions).toBe(1);

        await request(admin, "GET", quotes, 401);

        expect(
            (await signIn(email)).statusCode
        ).toBe(401);

        // Reactivate administrator
        await request(owner, "PATCH", url, 200, {
            isActive: true,
        });

        await request(
            await login(email),
            "GET",
            quotes,
            200
        );
    });

    it("revokes sessions, resets credentials and deletes only the admin", async () => {
        const owner = await loginAs("super_admin");

        const { id, email } = await seedUser("admin");

        const url = `${admins}/${id}`;

        const first = await login(email);

        // Revoke existing sessions
        const revoked = await request(
            owner,
            "POST",
            `${url}/revoke-sessions`,
            200,
            {}
        );

        expect(revoked.revokedSessions).toBe(1);

        await request(first, "GET", quotes, 401);

        // Reset administrator password
        const second = await login(email);

        const reset = await request(
            owner,
            "POST",
            `${url}/reset-password`,
            200,
            {}
        );

        expect(
            reset.administrator.mustChangePassword
        ).toBe(true);

        await request(second, "GET", quotes, 401);

        expect(
            (await signIn(email)).statusCode
        ).toBe(401);

        // Login using reset password
        const temp = await login(
            email,
            reset.temporaryPassword
        );

        // Delete administrator
        await request(owner, "DELETE", url, 200);

        // Verify session invalidation
        await request(temp, "GET", quotes, 401);

        expect(
            await request(owner, "GET", admins, 200)
        ).toEqual([]);
    });
});
