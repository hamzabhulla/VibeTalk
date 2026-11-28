import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS, withSecurityHeaders } from "./security-headers";

const EXPECTED_NAMES = [
  "X-Content-Type-Options",
  "X-Frame-Options",
  "Referrer-Policy",
  "Cross-Origin-Opener-Policy",
  "Permissions-Policy",
  "Strict-Transport-Security",
  "Content-Security-Policy",
];

function csp(): string {
  const entry = SECURITY_HEADERS.find(([name]) => name === "Content-Security-Policy");
  if (!entry) throw new Error("CSP header missing");
  return entry[1];
}

describe("SECURITY_HEADERS", () => {
  it("contains the seven headers in the canonical order", () => {
    expect(SECURITY_HEADERS.map(([name]) => name)).toEqual(EXPECTED_NAMES);
  });

  it("denies framing, sniffing, and cross-origin embedding", () => {
    const headers = new Map(SECURITY_HEADERS);
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toBe(
      "camera=(self), microphone=(self), geolocation=()",
    );
    expect(headers.get("Strict-Transport-Security")).toBe("max-age=31536000; includeSubDomains");
  });

  it("locks the CSP to self, the Supabase project, and Google Fonts", () => {
    expect(csp()).toContain("default-src 'self'");
    expect(csp()).toContain("object-src 'none'");
    expect(csp()).toContain("frame-src 'none'");
    expect(csp()).toContain("frame-ancestors 'none'");
    expect(csp()).toContain("navigate-to 'self'");
    expect(csp()).toContain("upgrade-insecure-requests");
    expect(csp()).toContain(
      "connect-src 'self' https://fkxgyhnivsaijzwpwpjf.supabase.co wss://fkxgyhnivsaijzwpwpjf.supabase.co",
    );
    expect(csp()).toContain("font-src 'self' https://fonts.gstatic.com");
  });
});

describe("withSecurityHeaders", () => {
  it("applies all seven headers and keeps status and body", async () => {
    const response = new Response("hello", {
      status: 201,
      headers: { "X-Custom": "keep" },
    });
    const result = withSecurityHeaders(response, new Request("https://example.com/rooms"));
    expect(result.status).toBe(201);
    expect(result.headers.get("X-Custom")).toBe("keep");
    for (const [name, value] of SECURITY_HEADERS) {
      expect(result.headers.get(name)).toBe(value);
    }
    expect(await result.text()).toBe("hello");
  });

  it("overwrites a weaker header the response already carried", () => {
    const response = new Response("x", {
      headers: { "X-Frame-Options": "SAMEORIGIN" },
    });
    const result = withSecurityHeaders(response, new Request("https://example.com/rooms"));
    expect(result.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("adds Cache-Control: no-cache only for /sw.js", () => {
    const sw = withSecurityHeaders(new Response("sw"), new Request("https://example.com/sw.js"));
    expect(sw.headers.get("Cache-Control")).toBe("no-cache");
    const page = withSecurityHeaders(
      new Response("page"),
      new Request("https://example.com/rooms"),
    );
    expect(page.headers.get("Cache-Control")).toBeNull();
  });

  it("preserves individual Set-Cookie values instead of merging them", () => {
    const headers = new Headers();
    headers.append("set-cookie", "a=1; Path=/");
    headers.append("set-cookie", "b=2; Path=/");
    const response = new Response("x", { headers });
    const result = withSecurityHeaders(response, new Request("https://example.com/rooms"));
    expect(result.headers.getSetCookie()).toEqual(["a=1; Path=/", "b=2; Path=/"]);
  });
});
