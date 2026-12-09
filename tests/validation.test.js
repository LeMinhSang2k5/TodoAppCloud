import { afterEach, describe, expect, it } from "vitest";
import { getJwtSecret, validateJwtConfig } from "../server/config/jwt.js";
import {
  buildAccessibleProjectsQuery,
  computeNextDueDate,
  getProjectAccess,
  isValidDueTime,
  isValidEmail,
  isValidObjectId,
  normalizeLabels,
  normalizeRecurrence,
  normalizeSubtasks,
} from "../server/utils/validation.js";

describe("JWT configuration", () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnv;
  });

  it("reads process.env.JWT_SECRET dynamically after import", () => {
    process.env.JWT_SECRET = "dynamic_secret_1234567890";
    expect(getJwtSecret()).toBe("dynamic_secret_1234567890");
  });

  it("throws in production if JWT_SECRET is missing or too short", () => {
    process.env.NODE_ENV = "production";
    delete process.env.JWT_SECRET;
    expect(() => validateJwtConfig()).toThrow();

    process.env.JWT_SECRET = "short";
    expect(() => validateJwtConfig()).toThrow();

    process.env.JWT_SECRET = "a_very_secure_production_secret_key_123";
    expect(validateJwtConfig()).toBe("a_very_secure_production_secret_key_123");
  });
});

describe("backend validation helpers", () => {
  it("validates ObjectIds, emails, and dueTime strings", () => {
    expect(isValidObjectId("507f1f77bcf86cd799439011")).toBe(true);
    expect(isValidObjectId("invalid-id")).toBe(false);
    expect(isValidObjectId("123456789012")).toBe(false);

    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("bad-email")).toBe(false);

    expect(isValidDueTime("")).toBe(true);
    expect(isValidDueTime("09:30")).toBe(true);
    expect(isValidDueTime("09:00 - 10:30")).toBe(true);
    expect(isValidDueTime("25:99")).toBe(false);
  });

  it("normalizes labels, subtasks, and recurrence", () => {
    expect(normalizeLabels([" Work ", "work", "Urgent", ""])).toEqual(["Work", "Urgent"]);
    expect(normalizeLabels("alpha, beta, ALPHA")).toEqual(["alpha", "beta"]);

    expect(
      normalizeSubtasks([
        { title: " Step 1 ", done: true },
        { title: "   ", done: false },
      ])
    ).toEqual([{ title: "Step 1", done: true }]);

    expect(normalizeRecurrence("WEEKLY")).toBe("weekly");
    expect(normalizeRecurrence("yearly")).toBe("none");
  });

  it("computes next recurring due dates including month-end rollover", () => {
    const daily = computeNextDueDate("2026-03-10T00:00:00.000Z", "daily");
    expect(daily.toISOString().slice(0, 10)).toBe("2026-03-11");

    const weekly = computeNextDueDate("2026-03-10T00:00:00.000Z", "weekly");
    expect(weekly.toISOString().slice(0, 10)).toBe("2026-03-17");

    const monthEnd = computeNextDueDate("2026-01-31T00:00:00.000Z", "monthly");
    expect(monthEnd.toISOString().slice(0, 10)).toBe("2026-02-28");
  });

  it("computes project access roles for owner, editor, viewer, and outsiders", () => {
    const project = {
      userId: "507f1f77bcf86cd799439011",
      sharedWith: [
        { email: "editor@team.com", role: "editor", status: "accepted" },
        { email: "viewer@team.com", role: "viewer", status: "pending" },
      ],
    };
    expect(getProjectAccess(project, "507f1f77bcf86cd799439011", "owner@team.com")).toBe("owner");
    expect(getProjectAccess(project, "507f1f77bcf86cd799439022", "editor@team.com")).toBe("editor");
    expect(getProjectAccess(project, "507f1f77bcf86cd799439033", "VIEWER@team.com")).toBe("viewer");
    expect(getProjectAccess(project, "507f1f77bcf86cd799439044", "stranger@team.com")).toBe(null);

    expect(buildAccessibleProjectsQuery("u1", "a@b.com")).toEqual({
      $or: [{ userId: "u1" }, { "sharedWith.email": "a@b.com" }],
    });
  });
});
