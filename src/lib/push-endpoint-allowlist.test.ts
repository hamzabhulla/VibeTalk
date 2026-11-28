import { describe, expect, it } from "vitest";
import {
  isAllowedPushEndpoint,
  isValidBase64UrlBytes,
  isValidP256dh,
  isValidPushAuth,
} from "./push-endpoint-allowlist";

describe("isAllowedPushEndpoint", () => {
  it("allows the exact-match push hosts", () => {
    expect(isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/x")).toBe(true);
    expect(isAllowedPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/abc")).toBe(
      true,
    );
  });

  it("allows Apple and Microsoft push domains and their subdomains", () => {
    expect(isAllowedPushEndpoint("https://push.apple.com/3/device/abc")).toBe(true);
    expect(isAllowedPushEndpoint("https://web.push.apple.com/3/device/abc")).toBe(true);
    expect(isAllowedPushEndpoint("https://notify.windows.com/wns/abc")).toBe(true);
    expect(isAllowedPushEndpoint("https://db5.notify.windows.com/wns/abc")).toBe(true);
  });

  it("matches hosts case-insensitively and ignores the port", () => {
    expect(isAllowedPushEndpoint("https://FCM.GOOGLEAPIS.COM/fcm/send/x")).toBe(true);
    expect(isAllowedPushEndpoint("https://fcm.googleapis.com:443/fcm/send/x")).toBe(true);
  });

  it("rejects non-HTTPS endpoints", () => {
    expect(isAllowedPushEndpoint("http://fcm.googleapis.com/fcm/send/x")).toBe(false);
    expect(isAllowedPushEndpoint("ftp://fcm.googleapis.com/x")).toBe(false);
  });

  it("rejects endpoints with embedded credentials", () => {
    expect(isAllowedPushEndpoint("https://user:pass@fcm.googleapis.com/fcm/send/x")).toBe(false);
  });

  it("rejects lookalike and unrelated hosts", () => {
    expect(isAllowedPushEndpoint("https://evil.com/hook")).toBe(false);
    expect(isAllowedPushEndpoint("https://fcm.googleapis.com.evil.com/x")).toBe(false);
    expect(isAllowedPushEndpoint("https://evilfcm.googleapis.com/x")).toBe(false);
    expect(isAllowedPushEndpoint("https://notpush.apple.com.evil.com/x")).toBe(false);
  });

  it("rejects malformed and empty endpoints", () => {
    expect(isAllowedPushEndpoint("not a url")).toBe(false);
    expect(isAllowedPushEndpoint("")).toBe(false);
  });
});

describe("isValidBase64UrlBytes", () => {
  it("accepts a value decoding to exactly the expected length", () => {
    const sixteen = Buffer.from(new Array(16).fill(0)).toString("base64url");
    expect(isValidBase64UrlBytes(sixteen, 16)).toBe(true);
    // The same bytes in padded standard-base64 form are also accepted.
    expect(isValidBase64UrlBytes(`${sixteen}==`, 16)).toBe(true);
  });

  it("checks the first byte when one is given", () => {
    const withPrefix = Buffer.from([0x04, ...new Array(64).fill(0)]).toString("base64url");
    expect(isValidBase64UrlBytes(withPrefix, 65, 0x04)).toBe(true);
    expect(isValidBase64UrlBytes(withPrefix, 65, 0x05)).toBe(false);
  });

  it("rejects wrong lengths, non-strings, and non-base64url characters", () => {
    const sixteen = Buffer.from(new Array(16).fill(0)).toString("base64url");
    expect(isValidBase64UrlBytes(sixteen, 15)).toBe(false);
    expect(isValidBase64UrlBytes(sixteen, 17)).toBe(false);
    expect(isValidBase64UrlBytes("", 16)).toBe(false);
    expect(isValidBase64UrlBytes(42, 16)).toBe(false);
    expect(isValidBase64UrlBytes(null, 16)).toBe(false);
    expect(isValidBase64UrlBytes(undefined, 16)).toBe(false);
    expect(isValidBase64UrlBytes("AB+CD/EF==", 16)).toBe(false);
  });
});

describe("isValidP256dh", () => {
  it("accepts a 65-byte uncompressed P-256 point (0x04 prefix)", () => {
    const point = Buffer.from([0x04, ...new Array(64).fill(7)]).toString("base64url");
    expect(isValidP256dh(point)).toBe(true);
  });

  it("rejects the wrong length or the wrong first byte", () => {
    const short = Buffer.from([0x04, ...new Array(63).fill(7)]).toString("base64url");
    expect(isValidP256dh(short)).toBe(false);
    const wrongPrefix = Buffer.from([0x05, ...new Array(64).fill(7)]).toString("base64url");
    expect(isValidP256dh(wrongPrefix)).toBe(false);
    expect(isValidP256dh("not-base64url!")).toBe(false);
  });
});

describe("isValidPushAuth", () => {
  it("accepts a 16-byte secret and rejects anything else", () => {
    const secret = Buffer.from(new Array(16).fill(9)).toString("base64url");
    expect(isValidPushAuth(secret)).toBe(true);
    const short = Buffer.from(new Array(15).fill(9)).toString("base64url");
    expect(isValidPushAuth(short)).toBe(false);
    expect(isValidPushAuth("")).toBe(false);
  });
});
