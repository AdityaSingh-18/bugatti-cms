import {
    describe,
    expect,
    it,
} from "vitest";

import {
    isEmptyAdministratorBody,
    parseAdministratorId,
    validateAdministratorInput,
    validateAdministratorStatus,
} from "../../../src/validators/administrator.validator.js";

// Administrator creation validation
describe("Administrator creation", () => {
    const admin = {
        name: "Alex",
        email: "alex@example.com",
    };

    it("trims the name and normalizes the email", () => {
        const result = validateAdministratorInput({
            name: " Alex ",
            email: " ALEX@Example.com ",
        });

        expect(result).toEqual({
            success: true,
            data: admin,
        });
    });

    it.each([
        { name: " " },
        { name: "a".repeat(101) },
        { email: "alex@example" },
        { email: "a..b@example.com" },
        { role: "super_admin" },
        { isActive: true },
    ])(
        "rejects invalid fields %j",
        (fields) => {
            const result = validateAdministratorInput({
                ...admin,
                ...fields,
            });

            expect(result.success).toBe(false);
        }
    );
});

// Administrator action validation
describe("Administrator actions", () => {
    const id = "AABBCCDD-1111-4222-8333-123456789ABC";

    it("normalizes a UUID v4 and rejects a different version", () => {
        expect(parseAdministratorId(id)).toBe(
            id.toLowerCase()
        );

        expect(
            parseAdministratorId(
                id.replace("-4222", "-1222")
            )
        ).toBeNull();
    });

    it.each([true, false])(
        "accepts isActive = %s",
        (isActive) => {
            const result = validateAdministratorStatus({
                isActive,
            });

            expect(result).toEqual({
                success: true,
                data: {
                    isActive,
                },
            });
        }
    );

    it.each([
        { isActive: "false" },
        { isActive: true, role: "admin" },
    ])(
        "rejects invalid status payload %j",
        (body) => {
            const result = validateAdministratorStatus(body);

            expect(result.success).toBe(false);
        }
    );

    it("accepts an omitted body or empty object for fieldless actions", () => {
        expect(isEmptyAdministratorBody(undefined)).toBe(true);
        expect(isEmptyAdministratorBody({})).toBe(true);
        expect(isEmptyAdministratorBody([])).toBe(false);
        expect(isEmptyAdministratorBody({ id })).toBe(false);
    });
});
