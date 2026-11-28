import { describe, expect, it } from "vitest";
import { ALLOWED_ATTACHMENT_MIMES, isAllowedAttachmentMime } from "./attachment-mimes";

const ALLOWED = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-msvideo",
  "video/x-matroska",
  "audio/mpeg",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/aac",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "application/json",
  "application/zip",
  "application/x-zip-compressed",
  "application/x-rar-compressed",
  "application/x-7z-compressed",
  "application/gzip",
  "application/x-tar",
];

const DENIED = [
  "text/html",
  "image/svg+xml",
  "application/javascript",
  "text/javascript",
  "application/x-msdownload",
  "application/x-executable",
  "application/x-sh",
  "video/avi",
  "audio/midi",
  "image/bmp",
  "application/x-php",
];

describe("ALLOWED_ATTACHMENT_MIMES", () => {
  it("contains exactly the documented allowlist", () => {
    expect(ALLOWED_ATTACHMENT_MIMES.size).toBe(ALLOWED.length);
    for (const mime of ALLOWED) {
      expect(ALLOWED_ATTACHMENT_MIMES.has(mime)).toBe(true);
    }
  });

  it("excludes scriptable and executable types", () => {
    for (const mime of DENIED) {
      expect(ALLOWED_ATTACHMENT_MIMES.has(mime)).toBe(false);
    }
  });
});

describe("isAllowedAttachmentMime", () => {
  it("allows every allowlisted type", () => {
    for (const mime of ALLOWED) {
      expect(isAllowedAttachmentMime(mime)).toBe(true);
    }
  });

  it("rejects dangerous and unlisted types", () => {
    for (const mime of DENIED) {
      expect(isAllowedAttachmentMime(mime)).toBe(false);
    }
  });

  it("allows the generic octet-stream fallback and a missing MIME", () => {
    expect(isAllowedAttachmentMime("application/octet-stream")).toBe(true);
    expect(isAllowedAttachmentMime(undefined)).toBe(true);
    expect(isAllowedAttachmentMime(null)).toBe(true);
    expect(isAllowedAttachmentMime("")).toBe(true);
  });

  it("matches MIME types case-sensitively", () => {
    expect(isAllowedAttachmentMime("IMAGE/PNG")).toBe(false);
    expect(isAllowedAttachmentMime("Image/Png")).toBe(false);
  });
});
