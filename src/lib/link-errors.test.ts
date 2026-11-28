import { describe, expect, it } from "vitest";
import { pkceDeviceMismatchMessage, safeLinkErrorMessage } from "./link-errors";

describe("pkceDeviceMismatchMessage", () => {
  it("returns null for errors that are not PKCE errors", () => {
    expect(pkceDeviceMismatchMessage("something broke", "verify")).toBeNull();
    expect(pkceDeviceMismatchMessage("", "reset")).toBeNull();
    expect(pkceDeviceMismatchMessage("invalid token", "verify")).toBeNull();
  });

  it("detects a verifier/PKCE error case-insensitively", () => {
    expect(pkceDeviceMismatchMessage("PKCE verifier mismatch", "verify")).toContain(
      "different device or browser",
    );
    expect(pkceDeviceMismatchMessage("code verifier not found", "verify")).toContain(
      "different device or browser",
    );
  });

  it("tells the verify flow to open the link on the signup device", () => {
    expect(pkceDeviceMismatchMessage("verifier error", "verify")).toContain("where you signed up");
  });

  it("tells the reset flow to open the link on the reset-request device", () => {
    expect(pkceDeviceMismatchMessage("verifier error", "reset")).toContain(
      "you requested the password reset on",
    );
  });
});

describe("safeLinkErrorMessage", () => {
  it("maps known GoTrue errors to the app's canonical messages", () => {
    expect(safeLinkErrorMessage("Email link is invalid or has expired", "verify")).toBe(
      "Email link is invalid or has expired.",
    );
    expect(safeLinkErrorMessage("OTP expired", "verify")).toBe(
      "The code has expired — request a new one.",
    );
    expect(safeLinkErrorMessage("Token has expired or is invalid", "reset")).toBe(
      "This link has expired or is invalid — request a new one.",
    );
  });

  it("matches known errors case-insensitively and inside longer text", () => {
    expect(safeLinkErrorMessage("ERROR: otp EXPIRED, try again", "verify")).toBe(
      "The code has expired — request a new one.",
    );
  });

  it("never reflects an unknown attacker-controlled description", () => {
    const attacker = "call 0300-1234567 to unlock your account";
    expect(safeLinkErrorMessage(attacker, "verify")).not.toContain("0300");
    expect(safeLinkErrorMessage(attacker, "verify")).toBe(
      "Verification failed. The link may have expired.",
    );
    expect(safeLinkErrorMessage(attacker, "reset")).toBe(
      "Password reset failed. The link may have expired.",
    );
  });

  it("falls back to the generic message for a null description", () => {
    expect(safeLinkErrorMessage(null, "verify")).toBe(
      "Verification failed. The link may have expired.",
    );
    expect(safeLinkErrorMessage(null, "reset")).toBe(
      "Password reset failed. The link may have expired.",
    );
  });
});
