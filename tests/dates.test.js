import { describe, expect, it } from "vitest";
import {
  formatDate,
  getTodayDateString,
  getTomorrowDateString,
  groupTasksByDate,
  isFutureDate,
  isPastDate,
  isToday,
  parseLocalDate,
  toDateKey,
  toLocalDateString,
} from "../src/utils/dates.js";

describe("date utilities", () => {
  it("formats local date without UTC off-by-one drift", () => {
    const localMidnight = new Date(2026, 11, 9, 0, 0, 0, 0); // Dec 9, 2026 00:00 local
    expect(toLocalDateString(localMidnight)).toBe("2026-12-09");
  });

  it("extracts date key cleanly from YYYY-MM-DD and UTC midnight ISO strings", () => {
    expect(toDateKey("2026-05-30")).toBe("2026-05-30");
    expect(toDateKey("2026-05-30T00:00:00.000Z")).toBe("2026-05-30");
    expect(toDateKey("")).toBe("");
    expect(toDateKey("not-a-date")).toBe("");
  });

  it("parses date keys into local Date objects matching the calendar day", () => {
    const parsed = parseLocalDate("2026-05-30T00:00:00.000Z");
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(4);
    expect(parsed.getDate()).toBe(30);
  });

  it("classifies today, past, and future dates accurately", () => {
    const today = getTodayDateString();
    const tomorrow = getTomorrowDateString();
    expect(isToday(today)).toBe(true);
    expect(isFutureDate(tomorrow)).toBe(true);
    expect(isPastDate("2000-01-01")).toBe(true);
    expect(isPastDate(today)).toBe(false);
    expect(formatDate(today)).toBe("Hôm nay");
    expect(formatDate(tomorrow)).toBe("Ngày mai");
  });

  it("groups tasks by date key with undated tasks last", () => {
    const groups = groupTasksByDate([
      { _id: "1", dueDate: null },
      { _id: "2", dueDate: "2026-06-02" },
      { _id: "3", dueDate: "2026-06-01" },
    ]);
    expect([...groups.keys()]).toEqual(["2026-06-01", "2026-06-02", "no-date"]);
  });
});
