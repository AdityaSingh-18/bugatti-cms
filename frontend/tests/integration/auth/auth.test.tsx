// @vitest-environment jsdom

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    cleanup,
    render,
    screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { App } from "../../../src/App";

import { AUTH_RECHECK_EVENT } from "../../../src/lib/api";

import type {
    AuthSessionResponse,
    UserRole,
} from "../../../src/types/auth";

// Exclude unrelated public homepage content
vi.mock("../../../src/pages/Home", () => ({
    Home: () => null,
}));

// Exclude decorative car showcase and its API request
vi.mock("../../../src/components/admin/auth/LoginShowcase", () => ({
    LoginShowcase: () => null,
}));

// Preserve nested routing without rendering the CMS layout
vi.mock("../../../src/layouts/AdminLayout", async () => ({
    AdminLayout: (await import("react-router-dom")).Outlet,
}));

// Simplify destination pages
vi.mock("../../../src/pages/admin/Dashboard", () => ({
    Dashboard: () => <h1>Dashboard</h1>,
}));

vi.mock("../../../src/pages/admin/Cars", () => ({
    Cars: () => <h1>Cars</h1>,
}));

vi.mock("../../../src/pages/admin/Administrators", () => ({
    Administrators: () => <h1>Administrators</h1>,
}));

// Reset browser state and rendered components
afterEach(() => {
    cleanup();

    vi.unstubAllGlobals();

    window.history.replaceState(null, "", "/");

    document.head
        .querySelector('meta[name="robots"]')
        ?.remove();

    document.title = "";
});

// Create a temporary authentication session
const session = (
    role: UserRole,
    mustChangePassword = false
): AuthSessionResponse => ({
    user: {
        id: "user-1",
        name: "Test User",
        email: "user@example.test",
        image: null,
        role,
        isActive: true,
        mustChangePassword,
    },

    session: {
        id: "session-1",
        expiresAt: new Date(
            Date.now() + 3600000
        ).toISOString(),
    },
});

// Successful authentication response
const ok = (
    data: AuthSessionResponse | null
) => {
    return Response.json({
        success: true,
        data,
    });
};

// Failed authentication response
const fail = (
    status: number,
    message: string
) => {
    return Response.json(
        {
            success: false,
            message,
        },
        {
            status,
        }
    );
};

// Render the application with controlled API responses
const setup = (
    path: string,
    ...responses: Response[]
) => {
    const fetchMock = vi.fn<typeof fetch>();

    for (const response of responses) {
        fetchMock.mockResolvedValueOnce(response);
    }

    vi.stubGlobal("fetch", fetchMock);

    window.history.replaceState(null, "", path);

    const user = userEvent.setup();

    render(<App />);

    return {
        user,
        fetchMock,
    };
};

// Find a button by its accessible name
const button = (
    name: string
) => {
    return screen.findByRole(
        "button",
        { name },
        { timeout: 3000 }
    );
};

// Wait for lazy-loaded page headings
const heading = (
    name: string
) => {
    return screen.findByRole(
        "heading",
        { name },
        { timeout: 3000 }
    );
};

// Login form interactions
describe("Login", () => {
    it("blocks empty fields and invalid email before submitting", async () => {
        const {
            user,
            fetchMock,
        } = setup(
            "/login",
            ok(null)
        );

        // Submit empty form
        await user.click(
            await button("Sign in")
        );

        screen.getByText(
            "Email address is required."
        );

        screen.getByText(
            "Password is required."
        );

        // Enter malformed email
        await user.type(
            screen.getByLabelText("Email address"),
            "bad-email"
        );

        await user.click(
            await button("Sign in")
        );

        screen.getByText(
            "Enter a valid email address."
        );

        // Only the initial session request should be made
        expect(fetchMock).toHaveBeenCalledTimes(1);

        expect(
            fetchMock.mock.calls[0][0]
        ).toBe("/api/auth/get-session");
    });

    it("fills demo credentials without signing in automatically", async () => {
        const {
            user,
            fetchMock,
        } = setup(
            "/login",
            ok(null)
        );

        // Enable password visibility
        await user.click(
            await button("Show password")
        );

        const password = screen.getByLabelText<HTMLInputElement>(
            "Password"
        );

        expect(password.type).toBe("text");

        // Enable remember me
        const remember = screen.getByLabelText<HTMLInputElement>(
            "Remember me"
        );

        await user.click(remember);

        expect(remember.checked).toBe(true);

        // Populate demo credentials
        await user.click(
            await button("Use demo credentials")
        );

        const email = screen.getByLabelText<HTMLInputElement>(
            "Email address"
        );

        expect(email.value).toBe(
            "demo@bugatti.example"
        );

        expect(password.value).not.toBe("");
        expect(password.type).toBe("password");
        expect(remember.checked).toBe(false);

        screen.getByText(
            "Credentials filled. Click Sign in to continue."
        );

        // Demo autofill should not submit the form
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("returns to the requested URL after sign-in", async () => {
        const path = "/admin/cars?status=draft#list";

        const {
            user,
            fetchMock,
        } = setup(
            path,

            // Initial unauthenticated session
            ok(null),

            // Successful sign-in
            ok(null),

            // Restored authenticated session
            ok(session("admin"))
        );

        // Verify redirect to login
        await heading("Welcome back");

        expect(
            window.location.pathname
        ).toBe("/login");

        // Enter login credentials
        await user.type(
            screen.getByLabelText("Email address"),
            "Editor@Example.com"
        );

        await user.type(
            screen.getByLabelText("Password"),
            "Test-password-42"
        );

        await user.click(
            screen.getByLabelText("Remember me")
        );

        await user.click(
            await button("Sign in")
        );

        // Verify original URL was restored
        await heading("Cars");

        expect(
            window.location.href
        ).toBe(window.location.origin + path);

        // Verify authentication request sequence
        expect(
            fetchMock.mock.calls.map(([url]) => url)
        ).toEqual([
            "/api/auth/get-session",
            "/api/auth/sign-in/email",
            "/api/auth/get-session",
        ]);

        const options = fetchMock.mock.calls[1][1];

        expect(options).toMatchObject({
            method: "POST",
            credentials: "include",
        });

        // Verify submitted credentials
        expect(
            JSON.parse(String(options?.body))
        ).toEqual({
            email: "editor@example.com",
            password: "Test-password-42",
            rememberMe: true,
        });
    });

    it("clears a failed login message when the password changes", async () => {
        const { user } = setup(
            "/login",
            ok(null),
            fail(401, "Sign-in failed.")
        );

        await user.click(
            await button("Use demo credentials")
        );

        await user.click(
            await button("Sign in")
        );

        // Display authentication error
        const alert = await screen.findByRole("alert");

        expect(alert.textContent).toBe(
            "Sign-in failed."
        );

        // Clear error after editing credentials
        await user.clear(
            screen.getByLabelText("Password")
        );

        expect(
            screen.queryByRole("alert")
        ).toBeNull();
    });

    it("dismisses the password change confirmation", async () => {
        const { user } = setup(
            "/login?passwordChanged=1",
            ok(null)
        );

        await heading("Welcome back");

        screen.getByText(
            "Password changed successfully"
        );

        await user.click(
            await button("Dismiss confirmation")
        );

        expect(
            screen.queryByText(
                "Password changed successfully"
            )
        ).toBeNull();

        expect(window.location.search).toBe("");
    });
});

// Authentication and role-based route protection
describe("Route protection", () => {
    it("redirects an authenticated user away from login", async () => {
        setup(
            "/login",
            ok(session("admin"))
        );

        await heading("Dashboard");

        expect(
            window.location.pathname
        ).toBe("/admin");
    });

    it.each([
        ["demo", "Dashboard", "/admin"],
        ["admin", "Dashboard", "/admin"],
        ["super_admin", "Administrators", "/admin/administrators"],
    ] as const)(
        "checks administrator access for %s",
        async (role, page, path) => {
            setup(
                "/admin/administrators",
                ok(session(role))
            );

            await heading(page);

            expect(
                window.location.pathname
            ).toBe(path);
        }
    );

    it("requires password replacement before showing the dashboard", async () => {
        setup(
            "/admin",
            ok(session("admin", true))
        );

        // Display mandatory password replacement
        await heading("Set your password");

        screen.getByLabelText(
            "Temporary password"
        );

        // Prevent dashboard access
        expect(
            screen.queryByText("Dashboard")
        ).toBeNull();
    });

    it("allows sign-out during mandatory password setup", async () => {
        const {
            user,
            fetchMock,
        } = setup(
            "/admin",
            ok(session("admin", true)),
            ok(null)
        );

        // Sign out without completing password setup
        await user.click(
            await button("Sign out")
        );

        await heading("Welcome back");

        expect(
            window.location.pathname
        ).toBe("/login");

        // Verify logout request
        expect(fetchMock).toHaveBeenCalledWith(
            "/api/auth/sign-out",
            expect.objectContaining({
                method: "POST",
                credentials: "include",
            })
        );
    });

    it("redirects an expired session to login", async () => {
        const expired = session("admin");

        expired.session.expiresAt = new Date(
            0
        ).toISOString();

        setup(
            "/admin",
            ok(expired)
        );

        await heading("Welcome back");

        expect(
            window.location.pathname
        ).toBe("/login");
    });

    it("retries a failed session check", async () => {
        const { user } = setup(
            "/admin",
            fail(503, "Unavailable"),
            ok(session("admin"))
        );

        // Display session verification failure
        await heading("Unable to verify session");

        // Retry authentication
        await user.click(
            await button("Try again")
        );

        // Restore dashboard access
        await heading("Dashboard");
    });

    it("leaves the CMS after session revocation", async () => {
        setup(
            "/admin",
            ok(session("admin")),
            ok(null)
        );

        // Initially authenticated
        await heading("Dashboard");

        // Trigger authentication revalidation
        window.dispatchEvent(
            new Event(AUTH_RECHECK_EVENT)
        );

        // Redirect after session revocation
        await heading("Welcome back");

        expect(
            window.location.pathname
        ).toBe("/login");

        expect(
            screen.queryByText("Dashboard")
        ).toBeNull();
    });
});
