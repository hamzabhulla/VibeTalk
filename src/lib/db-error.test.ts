import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dbErr } from "./db-error";

describe("dbErr", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns an Error carrying only the friendly message", () => {
    const error = dbErr(
      new Error('column "users"."secret" violates constraint'),
      "Could not load chats.",
    );
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("Could not load chats.");
    expect(error.message).not.toContain("users");
    expect(error.message).not.toContain("secret");
  });

  it("logs the real detail server-side for an Error", () => {
    dbErr(new Error("relation does not exist"), "Could not load chats.");
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      "[db] Could not load chats. Server detail:",
      "relation does not exist",
    );
  });

  it("logs the raw value when the error has no message", () => {
    dbErr("string failure", "Could not load chats.");
    expect(console.warn).toHaveBeenCalledWith(
      "[db] Could not load chats. Server detail:",
      "string failure",
    );
  });

  it("logs null when there is no error value at all", () => {
    dbErr(null, "Could not load chats.");
    expect(console.warn).toHaveBeenCalledWith("[db] Could not load chats. Server detail:", null);
  });
});
