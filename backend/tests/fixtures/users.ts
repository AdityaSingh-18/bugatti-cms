// Create a simulated authentication session
export const createSession = (
    role: string,
    overrides: {
        isActive?: boolean;
        mustChangePassword?: boolean | null;
    } = {}
) => ({
    user: {
        id: "user-1",
        name: "Test User",
        email: "user@example.test",
        role,
        isActive: true,
        mustChangePassword: false,
        ...overrides,
    },

    session: {
        id: "session-1",
    },
});
