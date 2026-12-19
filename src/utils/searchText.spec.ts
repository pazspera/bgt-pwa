import { describe, it, expect } from "vitest";
import { matchesSearch } from "./searchText";

describe("matchesSearch", () => {
  it.each([
    ["Ikki", "ik"],
    ["Ikki", " IKKI "],
    ["Café Internacional", "cafe"],
    ["Orleans", "orléans"],
    ["7 Wonders Duel", "duel 7"],
    ["Ikki", ""],
    ["Ikki", "   "],
  ])("%s coincide con '%s'", (text, search) => {
    expect(matchesSearch(text, search)).toBe(true);
  });

  it.each([["Ikki", "catan"], ["7 Wonders", "7 duel"]])("%s no coincide con '%s'", (text, search) => {
    expect(matchesSearch(text, search)).toBe(false);
  });
});
