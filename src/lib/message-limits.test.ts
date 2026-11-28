import { describe, expect, it } from "vitest";
import { MESSAGE_BODY_MAX_LENGTH, MessageTooLongError } from "./message-limits";

describe("MESSAGE_BODY_MAX_LENGTH", () => {
  it("caps stored bodies at 20,000 characters", () => {
    expect(MESSAGE_BODY_MAX_LENGTH).toBe(20_000);
  });
});

describe("MessageTooLongError", () => {
  it("is an Error with the right name", () => {
    const error = new MessageTooLongError(false);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("MessageTooLongError");
  });

  it("explains the plain-message limit", () => {
    expect(new MessageTooLongError(false).message).toBe(
      "This message is too long — shorten it and try again.",
    );
  });

  it("explains why encrypted messages grow with each member", () => {
    expect(new MessageTooLongError(true).message).toBe(
      "This message is too long for this encrypted room — encrypted messages grow with each member. Shorten it and try again.",
    );
  });
});
