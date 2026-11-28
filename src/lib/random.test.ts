import { describe, expect, it } from "vitest";
import { randomBase64Url } from "./random";

describe("randomBase64Url", () => {
  it("returns 43 characters by default (32 random bytes)", () => {
    expect(randomBase64Url()).toHaveLength(43);
  });

  it("returns the base64url length for the requested byte count", () => {
    expect(randomBase64Url(16)).toHaveLength(22);
    expect(randomBase64Url(1)).toHaveLength(2);
    expect(randomBase64Url(0)).toBe("");
  });

  it("uses only URL-safe base64 characters, with no padding", () => {
    for (let i = 0; i < 20; i++) {
      const value = randomBase64Url();
      expect(value).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(value).not.toContain("=");
      expect(value).not.toContain("+");
      expect(value).not.toContain("/");
    }
  });

  it("returns a different value on (essentially) every call", () => {
    const seen = new Set(Array.from({ length: 20 }, () => randomBase64Url()));
    expect(seen.size).toBe(20);
  });
});
