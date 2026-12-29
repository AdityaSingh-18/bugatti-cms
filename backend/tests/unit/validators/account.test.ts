import {
    describe,
    expect,
    it,
} from "vitest";

import {
    validatePasswordInput,
    validateProfileInput,
} from "../../../src/validators/account.validator.js";

// Profile update validation
describe("Profile updates", () => {
    it("trims and normalizes the display name", () => {
        const result = validateProfileInput({
            name: "  Rene\u0301  ",
        });

        expect(result).toEqual({
            success: true,
            data: {
                name: "René",
            },
        });
    });

    it("rejects attempts to change roles through the profile form", () => {
        const result = validateProfileInput({
            name: "Alex",
            role: "super_admin",
        });

        expect(result.success).toBe(false);
    });

    it("rejects control characters inside a name", () => {
        const result = validateProfileInput({
            name: "Alex\nSmith",
        });

        expect(result.success).toBe(false);
    });
});

// Password change validation
describe("Password changes", () => {
    const currentPassword = "current-test-password";

    it.each([12, 128])(
        "accepts a new password of %i characters",
        (length) => {
            const input = {
                currentPassword,
                newPassword: "a".repeat(length),
            };

            const result = validatePasswordInput(input);

            expect(result).toEqual({
                success: true,
                data: input,
            });
        }
    );

    it.each([11, 129])(
        "rejects a new password of %i characters",
        (length) => {
            const result = validatePasswordInput({
                currentPassword,
                newPassword: "a".repeat(length),
            });

            expect(result.success).toBe(false);
        }
    );

    it("rejects reuse of the current password", () => {
        const result = validatePasswordInput({
            currentPassword,
            newPassword: currentPassword,
        });

        expect(result.success).toBe(false);
    });
});
