import { describe, expect, it } from "vitest";
import { AV_PALETTES, paletteFor } from "./avatar-palette";

describe("paletteFor", () => {
  it("has exactly five palettes", () => {
    expect(AV_PALETTES.length).toBe(5);
  });

  it("always returns one of the palettes", () => {
    for (const name of ["", "Hamza", "Azaan", "Test User", "X", "😀"]) {
      expect(AV_PALETTES).toContain(paletteFor(name));
    }
  });

  it("is deterministic for the same name", () => {
    expect(paletteFor("Hamza")).toBe(paletteFor("Hamza"));
    expect(paletteFor("Azaan Manj")).toBe(paletteFor("Azaan Manj"));
  });

  it("maps the empty name to the first palette", () => {
    expect(paletteFor("")).toBe(AV_PALETTES[0]);
  });

  it("maps a single character by its char code modulo five", () => {
    // "a" is char code 97; 97 % 5 === 2.
    expect(paletteFor("a")).toBe(AV_PALETTES[2]);
  });
});
