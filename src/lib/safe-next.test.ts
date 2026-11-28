import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { safeNextPath } from "./safe-next";

const ORIGIN = "http://localhost:3000";

describe("safeNextPath", () => {
  beforeEach(() => {
    // The validator reads window.location.origin at call time.
    vi.stubGlobal("window", { location: { origin: ORIGIN } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("falls back to /rooms for a missing destination", () => {
    expect(safeNextPath(null)).toBe("/rooms");
    expect(safeNextPath(undefined)).toBe("/rooms");
    expect(safeNextPath("")).toBe("/rooms");
  });

  it("accepts the home route and the allowlisted app routes", () => {
    expect(safeNextPath("/")).toBe("/");
    expect(safeNextPath("/rooms")).toBe("/rooms");
    expect(safeNextPath("/rooms/abc-123")).toBe("/rooms/abc-123");
    expect(safeNextPath("/people")).toBe("/people");
    expect(safeNextPath("/people/xyz")).toBe("/people/xyz");
    expect(safeNextPath("/calls")).toBe("/calls");
    expect(safeNextPath("/profile")).toBe("/profile");
    expect(safeNextPath("/profile/settings")).toBe("/profile/settings");
  });

  it("keeps the query and fragment intact", () => {
    expect(safeNextPath("/rooms?x=1#frag")).toBe("/rooms?x=1#frag");
    expect(safeNextPath("/rooms?x=1&x=2")).toBe("/rooms?x=1&x=2");
  });

  it("keeps an encoded pathname as-is once the decoded form is allowed", () => {
    expect(safeNextPath("/rooms%2fabc")).toBe("/rooms%2fabc");
  });

  it("rejects auth routes, so login can never loop back to itself", () => {
    for (const path of [
      "/login",
      "/register",
      "/join",
      "/reset-password",
      "/auth/callback",
      "/set-password",
    ]) {
      expect(safeNextPath(path)).toBe("/rooms");
    }
  });

  it("rejects unknown routes", () => {
    expect(safeNextPath("/unknown")).toBe("/rooms");
    expect(safeNextPath("/room")).toBe("/rooms");
    expect(safeNextPath("/roomss")).toBe("/rooms");
  });

  it("rejects absolute and protocol-relative external URLs", () => {
    expect(safeNextPath("https://evil.com")).toBe("/rooms");
    expect(safeNextPath("https://evil.com/rooms")).toBe("/rooms");
    // Discriminating case: without the origin check this returns "/profile".
    expect(safeNextPath("https://evil.com/profile")).toBe("/rooms");
    expect(safeNextPath("//evil.com")).toBe("/rooms");
    expect(safeNextPath("//evil.com/rooms")).toBe("/rooms");
    expect(safeNextPath("javascript:alert(1)")).toBe("/rooms");
  });

  it("rejects an encoded protocol-relative path", () => {
    expect(safeNextPath("/%2F%2Fevil.com")).toBe("/rooms");
  });

  it("rejects backslashes, raw or encoded", () => {
    expect(safeNextPath("/\\evil.com")).toBe("/rooms");
    expect(safeNextPath("/rooms\\x")).toBe("/rooms");
    expect(safeNextPath("/%5cevil.com")).toBe("/rooms");
    expect(safeNextPath("/rooms?x=%5c")).toBe("/rooms");
  });

  it("rejects control characters, raw or encoded", () => {
    expect(safeNextPath("/rooms\n")).toBe("/rooms");
    expect(safeNextPath("/rooms%00")).toBe("/rooms");
    expect(safeNextPath("/rooms%1f")).toBe("/rooms");
    expect(safeNextPath("/rooms%7f")).toBe("/rooms");
  });

  it("rejects a malformed percent sequence", () => {
    expect(safeNextPath("/rooms/%zz")).toBe("/rooms");
  });
});
