import { describe, expect, it } from "vitest";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, passwordPolicyError } from "./password-policy";

describe("passwordPolicyError", () => {
  it("exposes the documented min/max constants", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(PASSWORD_MAX_LENGTH).toBe(72);
  });

  it("accepts an ordinary strong password", () => {
    expect(passwordPolicyError("Tr0ub4dor&3")).toBeNull();
  });

  it("accepts a padded-but-real password", () => {
    expect(passwordPolicyError("  secret  ")).toBeNull();
  });

  it("rejects an empty password as all whitespace", () => {
    expect(passwordPolicyError("")).toBe("Password cannot be all whitespace.");
  });

  it("rejects a password of only spaces as all whitespace", () => {
    expect(passwordPolicyError("        ")).toBe("Password cannot be all whitespace.");
  });

  it("rejects a password of only invisible format characters", () => {
    expect(passwordPolicyError("\u200B".repeat(8))).toBe("Password cannot be all whitespace.");
  });

  it("rejects short passwords with the min-length message", () => {
    expect(passwordPolicyError("a")).toBe("Password must be at least 8 characters.");
    expect(passwordPolicyError("short7!")).toBe("Password must be at least 8 characters.");
  });

  it("checks length before the blocklist", () => {
    // "qwerty" is blocklisted, but at 6 chars the min-length
    // message wins because that check runs first.
    expect(passwordPolicyError("qwerty")).toBe("Password must be at least 8 characters.");
  });

  it("counts length in code points, not UTF-16 units", () => {
    // 4 emoji are 8 UTF-16 units but only 4 code points.
    expect(passwordPolicyError("😀😀😀😀")).toBe("Password must be at least 8 characters.");
    expect(passwordPolicyError("😀😀😀😀😀😀😀😀")).toBeNull();
  });

  it("does not count invisible format characters toward the minimum", () => {
    expect(passwordPolicyError("a" + "\u200B".repeat(7))).toBe(
      "Password must be at least 8 characters.",
    );
  });

  it("measures the maximum in bytes, not characters", () => {
    expect(passwordPolicyError("a".repeat(72))).toBeNull();
    expect(passwordPolicyError("a".repeat(73))).toBe(
      "Password must fit in 72 bytes — multi-byte characters count more than one.",
    );
    // "é" is 2 bytes: 36 fit in 72 bytes, 37 do not.
    expect(passwordPolicyError("é".repeat(36))).toBeNull();
    expect(passwordPolicyError("é".repeat(37))).toBe(
      "Password must fit in 72 bytes — multi-byte characters count more than one.",
    );
  });

  it("blocks common passwords, case-insensitively, on exact match only", () => {
    expect(passwordPolicyError("password")).toBe(
      "This password is too common — choose a less guessable one.",
    );
    expect(passwordPolicyError("PASSWORD")).toBe(
      "This password is too common — choose a less guessable one.",
    );
    expect(passwordPolicyError("12345678")).toBe(
      "This password is too common — choose a less guessable one.",
    );
    expect(passwordPolicyError("aaaaaaaa")).toBe(
      "This password is too common — choose a less guessable one.",
    );
    // A near-miss is not an exact match, so it passes.
    expect(passwordPolicyError("password123!")).toBeNull();
  });
});
