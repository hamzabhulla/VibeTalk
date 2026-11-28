import { describe, expect, it } from "vitest";
import {
  callMessageIcon,
  callMessageSummary,
  callPreviewText,
  formatCallDuration,
  parseCallMessage,
} from "./call-message";

describe("parseCallMessage", () => {
  it("returns null for missing or unparseable bodies", () => {
    expect(parseCallMessage(null)).toBeNull();
    expect(parseCallMessage(undefined)).toBeNull();
    expect(parseCallMessage("")).toBeNull();
    expect(parseCallMessage("not json")).toBeNull();
    expect(parseCallMessage("{}")).toBeNull();
  });

  it("parses the server wire shape ({call, status, duration})", () => {
    expect(
      parseCallMessage(JSON.stringify({ call: "voice", status: "completed", duration: 332 })),
    ).toEqual({ type: "voice", status: "completed", duration: 332 });
  });

  it("also accepts the type field", () => {
    expect(
      parseCallMessage(JSON.stringify({ type: "video", status: "missed", duration: 0 })),
    ).toEqual({ type: "video", status: "missed", duration: 0 });
  });

  it("accepts every documented status", () => {
    for (const status of ["completed", "missed", "declined", "failed", "cancelled"] as const) {
      expect(parseCallMessage(JSON.stringify({ call: "voice", status, duration: 0 }))).toEqual({
        type: "voice",
        status,
        duration: 0,
      });
    }
  });

  it("rejects an unknown type or status", () => {
    expect(
      parseCallMessage(JSON.stringify({ call: "audio", status: "completed", duration: 5 })),
    ).toBeNull();
    expect(
      parseCallMessage(JSON.stringify({ call: "voice", status: "ringing", duration: 5 })),
    ).toBeNull();
  });

  it("clamps negative durations to zero and floors fractions", () => {
    expect(
      parseCallMessage(JSON.stringify({ call: "voice", status: "completed", duration: -30 })),
    ).toEqual({ type: "voice", status: "completed", duration: 0 });
    expect(
      parseCallMessage(JSON.stringify({ call: "voice", status: "completed", duration: 90.9 })),
    ).toEqual({ type: "voice", status: "completed", duration: 90 });
  });

  it("treats a missing or non-numeric duration as zero", () => {
    expect(parseCallMessage(JSON.stringify({ call: "voice", status: "missed" }))).toEqual({
      type: "voice",
      status: "missed",
      duration: 0,
    });
    expect(
      parseCallMessage(JSON.stringify({ call: "voice", status: "missed", duration: "abc" })),
    ).toEqual({ type: "voice", status: "missed", duration: 0 });
    expect(
      parseCallMessage(JSON.stringify({ call: "voice", status: "missed", duration: "120" })),
    ).toEqual({ type: "voice", status: "missed", duration: 120 });
  });
});

describe("formatCallDuration", () => {
  it("formats minutes and zero-padded seconds", () => {
    expect(formatCallDuration(0)).toBe("0:00");
    expect(formatCallDuration(5)).toBe("0:05");
    expect(formatCallDuration(65)).toBe("1:05");
    expect(formatCallDuration(332)).toBe("5:32");
    expect(formatCallDuration(3600)).toBe("60:00");
  });
});

describe("callMessageIcon", () => {
  it("uses the video icon for video and the phone icon for voice", () => {
    expect(callMessageIcon("video")).toBe("📹");
    expect(callMessageIcon("voice")).toBe("📞");
  });
});

describe("callMessageSummary", () => {
  it("summarises each status", () => {
    expect(callMessageSummary({ type: "voice", status: "completed", duration: 332 })).toBe(
      "Voice call · 5:32",
    );
    expect(callMessageSummary({ type: "video", status: "completed", duration: 65 })).toBe(
      "Video call · 1:05",
    );
    expect(callMessageSummary({ type: "voice", status: "missed", duration: 0 })).toBe(
      "Missed voice call",
    );
    expect(callMessageSummary({ type: "video", status: "missed", duration: 0 })).toBe(
      "Missed video call",
    );
    expect(callMessageSummary({ type: "voice", status: "cancelled", duration: 0 })).toBe(
      "Cancelled voice call",
    );
    expect(callMessageSummary({ type: "voice", status: "declined", duration: 0 })).toBe(
      "Voice call · Declined",
    );
    expect(callMessageSummary({ type: "video", status: "failed", duration: 0 })).toBe(
      "Video call · Failed",
    );
  });
});

describe("callPreviewText", () => {
  it("combines icon and summary for a valid call message", () => {
    expect(callPreviewText(JSON.stringify({ call: "voice", status: "missed", duration: 0 }))).toBe(
      "📞 Missed voice call",
    );
    expect(
      callPreviewText(JSON.stringify({ call: "video", status: "completed", duration: 332 })),
    ).toBe("📹 Video call · 5:32");
  });

  it("never renders the raw body for an unparseable payload", () => {
    expect(callPreviewText("Call me back <script>")).toBe("Call");
    expect(callPreviewText(null)).toBe("Call");
  });
});
