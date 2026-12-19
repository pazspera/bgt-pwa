import { describe, it, expect } from "vitest";
import { getPlayerCounts } from "./boardgame";

describe("getPlayerCounts", () => {
  it.each([
    ["Best with 5 players", "5"],
    ["Best with 10 players", "10"],
    ["Recommended with 4–5 players", "4–5"],
    ["Recommended with 2, 4–5 players", "2, 4–5"],
    ["Best with 6+ players", "6+"],
    ["Recommended with 3–6+ players", "3–6+"],
    ["3,4", "3, 4"],
  ])("%s → %s", (phrase, expected) => {
    expect(getPlayerCounts(phrase)).toBe(expected);
  });

  it("sin cantidades devuelve null", () => {
    expect(getPlayerCounts(undefined)).toBeNull();
    expect(getPlayerCounts("")).toBeNull();
    expect(getPlayerCounts("Catan")).toBeNull();
  });
});
