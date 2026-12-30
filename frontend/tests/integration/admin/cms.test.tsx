// @vitest-environment jsdom

import type { ReactElement } from "react";

import {
    afterEach,
    beforeAll,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cleanup,
    render,
    screen,
    within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
    MemoryRouter,
    Route,
    Routes,
} from "react-router-dom";

import { AuthProvider } from "../../../src/context/AuthProvider";
import { ProtectedRoute } from "../../../src/routes/ProtectedRoute";

import { Banners } from "../../../src/pages/admin/Banners";
import { BrandStories } from "../../../src/pages/admin/BrandStories";
import { Cars } from "../../../src/pages/admin/Cars";
import { LivePosts } from "../../../src/pages/admin/LivePosts";
import { Quotes } from "../../../src/pages/admin/Quotes";

import type {
    AuthSessionResponse,
    UserRole,
} from "../../../src/types/auth";

import type { Quote } from "../../../src/types/quote";

// Disable editor animations during testing
vi.mock("framer-motion", async (importOriginal) => ({
    ...await importOriginal<typeof import("framer-motion")>(),
    useReducedMotion: () => true,
}));

// Supply missing dialog methods in jsdom
beforeAll(() => {
    const proto = HTMLDialogElement.prototype;

    if (typeof proto.showModal === "function") return;

    proto.showModal = function () {
        this.open = true;
    };

    proto.close = function () {
        this.open = false;
    };

    return () => {
        Reflect.deleteProperty(proto, "showModal");
        Reflect.deleteProperty(proto, "close");
    };
});

// Restore browser state between tests
afterEach(() => {
    cleanup();

    vi.unstubAllGlobals();
});

// Create a successful API response
const ok = (data: unknown) => {
    return Response.json({
        success: true,
        data,
    });
};

// Render an authenticated CMS page
const setup = (
    page: ReactElement,
    role: UserRole,
    quotes: Quote[] = []
) => {
    const session: AuthSessionResponse = {
        user: {
            id: "user-1",
            name: "Test User",
            email: "user@example.test",
            image: null,
            role,
            isActive: true,
            mustChangePassword: false,
        },
        session: {
            id: "session-1",
            expiresAt: new Date(
                Date.now() + 3600000
            ).toISOString(),
        },
    };

    // Mock authentication and CMS requests
    const fetchMock = vi.fn<typeof fetch>(
        async (url, options) => {
            if ((options?.method ?? "GET") === "GET") {
                switch (url) {
                    case "/api/auth/get-session":
                        return ok(session);

                    case "/api/admin/hero":
                        return ok(null);

                    case "/api/admin/quotes":
                        return ok(quotes);

                    case "/api/admin/features":
                    case "/api/admin/brand-stories":
                    case "/api/admin/cars":
                    case "/api/admin/posts":
                        return ok([]);
                }
            }

            throw new Error(
                `Unexpected request to ${url}`
            );
        }
    );

    vi.stubGlobal("fetch", fetchMock);

    vi.stubGlobal("matchMedia", () => ({
        matches: true,
        addListener: vi.fn(),
        removeListener: vi.fn(),
    }));

    const user = userEvent.setup();

    render(
        <MemoryRouter initialEntries={["/admin"]}>
            <AuthProvider>
                <Routes>
                    <Route element={<ProtectedRoute />}>
                        <Route
                            path="/admin"
                            element={page}
                        />
                    </Route>
                </Routes>
            </AuthProvider>
        </MemoryRouter>
    );

    // Retrieve requests that modify CMS content
    const writes = () => fetchMock.mock.calls.filter(
        ([, options]) => (options?.method ?? "GET") !== "GET"
    );

    return {
        user,
        fetchMock,
        writes,
    };
};

// CMS editor actions and expected validation messages
const editors = [
    [
        "Set up hero",
        <Banners />,
        "Save and publish",
        "Background video is required.",
    ],
    [
        "Add feature",
        <Banners />,
        "Save and publish",
        "Background video is required.",
    ],
    [
        "Add Story",
        <BrandStories />,
        "Create and publish",
        "Story title is required.",
    ],
    [
        "Add car",
        <Cars />,
        "Save draft",
        "Model name is required.",
    ],
    [
        "Add Post",
        <LivePosts />,
        "Create post",
        "A post image is required.",
    ],
    [
        "Create quotes",
        <Quotes />,
        "Create quotes",
        "Quote text is required.",
    ],
] as const;

// Editor validation and demo permissions
describe.each(editors)(
    "%s",
    (action, page, label, message) => {
        const open = async (role: UserRole) => {
            const {
                user,
                writes,
            } = setup(page, role);

            await user.click(
                await screen.findByRole("button", {
                    name: action,
                })
            );

            const editor = within(
                await screen.findByRole("dialog")
            );

            const submit = editor.getByRole<HTMLButtonElement>(
                "button",
                {
                    name: label,
                }
            );

            return {
                user,
                writes,
                editor,
                submit,
            };
        };

        it("validates empty input before sending a request", async () => {
            const {
                user,
                writes,
                editor,
                submit,
            } = await open("admin");

            await user.click(submit);

            expect(
                editor.getAllByText(message).length
            ).toBeGreaterThan(0);

            expect(writes()).toHaveLength(0);
        });

        it("lets demo users preview the editor with saving disabled", async () => {
            const {
                user,
                writes,
                editor,
                submit,
            } = await open("demo");

            expect(
                editor.getByText("Demo mode.")
            ).toBeTruthy();

            expect(submit.disabled).toBe(true);

            await user.click(submit);

            expect(writes()).toHaveLength(0);
        });
    }
);

// Existing quote collection
const pair = [
    {
        id: 7,
        text: "Born from speed",
        displayOrder: 1,
    },
    {
        id: 9,
        text: "Driven by perfection",
        displayOrder: 2,
    },
];

const third = {
    id: 12,
    text: "A new era",
    displayOrder: 3,
};

// Find a button by its accessible name
const button = (name: string) => {
    return screen.getByRole<HTMLButtonElement>(
        "button",
        {
            name,
        }
    );
};

// Quote management workflows
describe("Quote management", () => {
    it("rejects duplicates and creates a trimmed initial pair", async () => {
        const {
            user,
            fetchMock,
            writes,
        } = setup(<Quotes />, "admin");

        await user.click(
            await screen.findByRole("button", {
                name: "Create quotes",
            })
        );

        const editor = within(
            screen.getByRole("dialog")
        );

        const [first, second] = editor.getAllByRole("textbox");

        const save = editor.getByRole("button", {
            name: "Create quotes",
        });

        // Reject case-insensitive duplicate quotes
        await user.type(first, "  Born from speed  ");
        await user.type(second, "BORN FROM SPEED");

        await user.click(save);

        expect(
            editor.getByText("This quote already exists.")
        ).toBeTruthy();

        expect(writes()).toHaveLength(0);

        // Replace the duplicate with a valid quote
        await user.clear(second);
        await user.type(second, pair[1].text);

        fetchMock.mockResolvedValueOnce(
            ok(pair)
        );

        await user.click(save);

        expect(
            await screen.findByText(pair[1].text)
        ).toBeTruthy();

        // Verify normalized creation request
        expect(writes()).toEqual([
            [
                "/api/admin/quotes",
                expect.objectContaining({
                    method: "POST",
                    body: JSON.stringify({
                        texts: pair.map(
                            (quote) => quote.text
                        ),
                    }),
                }),
            ],
        ]);
    });

    it("filters quotes locally and restores the list when cleared", async () => {
        const {
            user,
            fetchMock,
        } = setup(<Quotes />, "admin", pair);

        await screen.findByText(pair[0].text);

        const search = screen.getByRole("textbox", {
            name: "Search quotes",
        });

        await user.type(search, "SPEED");

        expect(
            screen.getByText(pair[0].text)
        ).toBeTruthy();

        expect(
            screen.queryByText(pair[1].text)
        ).toBeNull();

        // Restore the complete collection
        await user.clear(search);

        expect(
            screen.getByText(pair[1].text)
        ).toBeTruthy();

        // Session and initial quotes request only
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("keeps an edit after a failed save and retries the correct ID", async () => {
        const {
            user,
            fetchMock,
            writes,
        } = setup(<Quotes />, "admin", pair);

        await screen.findByText(pair[0].text);

        await user.click(
            button("Edit quote 1")
        );

        const editor = within(
            screen.getByRole("dialog")
        );

        const input = editor.getByRole<HTMLTextAreaElement>(
            "textbox"
        );

        const save = editor.getByRole("button", {
            name: "Save changes",
        });

        const text = "A new vision";

        await user.clear(input);
        await user.type(input, text);

        // Simulate a failed update
        fetchMock.mockResolvedValueOnce(
            Response.json(
                {
                    success: false,
                    message: "Save failed.",
                },
                {
                    status: 500,
                }
            )
        );

        await user.click(save);

        expect(
            await editor.findByText("Save failed.")
        ).toBeTruthy();

        // Preserve unsaved input and existing collection
        expect(input.value).toBe(text);

        expect(
            screen.getByText(pair[0].text)
        ).toBeTruthy();

        // Retry the update
        fetchMock.mockResolvedValueOnce(
            ok({
                ...pair[0],
                text,
            })
        );

        await user.click(save);

        expect(
            screen.queryByRole("dialog")
        ).toBeNull();

        expect(
            screen.getByText(text)
        ).toBeTruthy();

        expect(writes()).toHaveLength(2);

        for (const [url, options] of writes()) {
            expect(url).toBe("/api/admin/quotes/7");

            expect(options).toMatchObject({
                method: "PATCH",
                body: JSON.stringify({
                    text,
                }),
            });
        }
    });

    it("requires confirmation and protects the last two quotes", async () => {
        const {
            user,
            fetchMock,
            writes,
        } = setup(
            <Quotes />,
            "admin",
            [...pair, third]
        );

        await screen.findByText(third.text);

        // Cancel deletion
        await user.click(
            button("Delete quote 3")
        );

        await user.click(
            button("Cancel")
        );

        expect(writes()).toHaveLength(0);

        expect(
            screen.getByText(third.text)
        ).toBeTruthy();

        // Confirm deletion
        await user.click(
            button("Delete quote 3")
        );

        fetchMock.mockResolvedValueOnce(
            ok(pair)
        );

        await user.click(
            button("Delete quote")
        );

        expect(writes()).toEqual([
            [
                "/api/admin/quotes/12",
                expect.objectContaining({
                    method: "DELETE",
                }),
            ],
        ]);

        expect(
            screen.queryByText(third.text)
        ).toBeNull();

        // Prevent deletion below the minimum
        expect(
            button("Delete quote 1").disabled
        ).toBe(true);

        expect(
            button("Delete quote 2").disabled
        ).toBe(true);
    });

    it("blocks demo deletion even above the two-quote minimum", async () => {
        const {
            user,
            writes,
        } = setup(
            <Quotes />,
            "demo",
            [...pair, third]
        );

        await screen.findByText(third.text);

        const remove = button("Delete quote 3");

        expect(remove.disabled).toBe(true);

        await user.click(remove);

        expect(
            screen.queryByRole("dialog")
        ).toBeNull();

        expect(writes()).toHaveLength(0);
    });

    it("sends both the previous and new quote order", async () => {
        const {
            user,
            fetchMock,
            writes,
        } = setup(<Quotes />, "super_admin", pair);

        await screen.findByText(pair[0].text);

        await user.click(
            button("Reorder")
        );

        // Saving requires an actual order change
        expect(
            button("Save order").disabled
        ).toBe(true);

        await user.click(
            button("Move quote 2 up")
        );

        fetchMock.mockResolvedValueOnce(
            ok([
                {
                    ...pair[1],
                    displayOrder: 1,
                },
                {
                    ...pair[0],
                    displayOrder: 2,
                },
            ])
        );

        await user.click(
            button("Save order")
        );

        expect(writes()).toHaveLength(1);

        const [[url, options]] = writes();

        expect(url).toBe("/api/admin/quotes/reorder");

        expect(options?.method).toBe("PATCH");

        expect(
            JSON.parse(String(options?.body))
        ).toEqual({
            quoteIds: [9, 7],
            previousIds: [7, 9],
        });

        // Verify the updated display order
        expect(
            screen.getAllByText(
                /Born from speed|Driven by perfection/
            )[0].textContent
        ).toBe(pair[1].text);
    });
});
