import { describe, expect, it } from "vitest";
import { initialsOf } from "./initials";

describe("initialsOf", () => {
  it("takes the first letter of the first and last words", () => {
    expect(initialsOf("Azaan Manj")).toBe("AM");
    expect(initialsOf("John Doe")).toBe("JD");
    expect(initialsOf("a b c")).toBe("AC");
  });

  it("ignores a parenthesised word when picking initials", () => {
    expect(initialsOf("HAMZA (Admin)")).toBe("HA");
    expect(initialsOf("John (Admin)")).toBe("JA");
  });

  it("returns one letter for a single word", () => {
    expect(initialsOf("Test")).toBe("T");
    expect(initialsOf("  John")).toBe("J");
  });

  it("returns ? when there is no letter at all", () => {
    expect(initialsOf("")).toBe("?");
    expect(initialsOf("   ")).toBe("?");
    expect(initialsOf("123 456")).toBe("?");
    expect(initialsOf("!!!")).toBe("?");
  });

  it("strips leading non-letters from each word", () => {
    expect(initialsOf("!!!John")).toBe("J");
    expect(initialsOf("123John Doe")).toBe("JD");
  });

  it("handles extra whitespace and hyphenated names", () => {
    expect(initialsOf("John  Doe")).toBe("JD");
    expect(initialsOf("Mary-Jane Watson")).toBe("MW");
    expect(initialsOf("O'Brien Smith")).toBe("OS");
  });

  it("uppercases unicode letters", () => {
    expect(initialsOf("Émile Zola")).toBe("ÉZ");
    expect(initialsOf("łukasz nowak")).toBe("ŁN");
  });
});
