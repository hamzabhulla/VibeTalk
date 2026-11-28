import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { rpcMock, getRequestMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  getRequestMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc: rpcMock },
}));

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: getRequestMock,
}));

import { checkRateLimit, checkRateLimitKey, getClientIp } from "./rate-limit";

function requestWith(headers: Record<string, string>) {
  return { headers: new Headers(headers) };
}

describe("getClientIp", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    getRequestMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("trusts cf-connecting-ip only on the Cloudflare host", () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "hc.hcroom.workers.dev",
        "cf-connecting-ip": "1.2.3.4",
      }),
    );
    expect(getClientIp()).toBe("1.2.3.4");
  });

  it("takes the first entry of a cf-connecting-ip list", () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "hc.hcroom.workers.dev",
        "cf-connecting-ip": "1.2.3.4, 5.6.7.8",
      }),
    );
    expect(getClientIp()).toBe("1.2.3.4");
  });

  it("returns null on the Cloudflare host when the edge header is missing", () => {
    // A request that bypassed the edge must not fall back to
    // attacker-controlled X-Forwarded-For.
    getRequestMock.mockReturnValue(
      requestWith({
        host: "hc.hcroom.workers.dev",
        "x-forwarded-for": "9.9.9.9",
      }),
    );
    expect(getClientIp()).toBeNull();
  });

  it("trusts x-vercel-forwarded-for only on the Vercel host", () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "vibetalk-one.vercel.app",
        "x-vercel-forwarded-for": "9.9.9.9",
      }),
    );
    expect(getClientIp()).toBe("9.9.9.9");
  });

  it("ignores cf-connecting-ip on the Vercel host", () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "vibetalk-one.vercel.app",
        "cf-connecting-ip": "1.2.3.4",
        "x-forwarded-for": "9.9.9.9",
      }),
    );
    expect(getClientIp()).toBeNull();
  });

  it("matches the production hosts case-insensitively", () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "HC.HCROOM.WORKERS.DEV",
        "cf-connecting-ip": "1.2.3.4",
      }),
    );
    expect(getClientIp()).toBe("1.2.3.4");
  });

  it("takes the last X-Forwarded-For entry on an unknown host", () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "localhost:3000",
        "x-forwarded-for": "1.1.1.1, 2.2.2.2",
      }),
    );
    expect(getClientIp()).toBe("2.2.2.2");
  });

  it("returns null when no header yields an IP", () => {
    getRequestMock.mockReturnValue(requestWith({ host: "localhost:3000" }));
    expect(getClientIp()).toBeNull();
  });

  it("returns null when reading the request throws", () => {
    getRequestMock.mockImplementation(() => {
      throw new Error("no request");
    });
    expect(getClientIp()).toBeNull();
  });
});

describe("checkRateLimitKey", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    getRequestMock.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows the attempt when the RPC returns true", async () => {
    rpcMock.mockResolvedValue({ data: true, error: null });
    await expect(checkRateLimitKey("key-1", 5, 60)).resolves.toBeUndefined();
    expect(rpcMock).toHaveBeenCalledWith("check_rate_limit", {
      p_key: "key-1",
      p_limit: 5,
      p_window_seconds: 60,
    });
  });

  it("blocks when the RPC returns false", async () => {
    rpcMock.mockResolvedValue({ data: false, error: null });
    await expect(checkRateLimitKey("key-1", 5, 60)).rejects.toThrow("Too many attempts");
  });

  it("blocks on an unexpected null RPC result", async () => {
    rpcMock.mockResolvedValue({ data: null, error: null });
    await expect(checkRateLimitKey("key-1", 5, 60)).rejects.toThrow("Too many attempts");
  });

  it("fails closed when the RPC reports an error", async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: "db down" } });
    await expect(checkRateLimitKey("key-1", 5, 60)).rejects.toThrow("Rate limit check failed");
    expect(console.error).toHaveBeenCalled();
  });

  it("lets a thrown RPC error propagate instead of allowing the attempt", async () => {
    rpcMock.mockRejectedValue(new Error("db down"));
    await expect(checkRateLimitKey("key-1", 5, 60)).rejects.toThrow("db down");
  });
});

describe("checkRateLimit", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    getRequestMock.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keys the bucket by the resolved client IP", async () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "hc.hcroom.workers.dev",
        "cf-connecting-ip": "1.2.3.4",
      }),
    );
    rpcMock.mockResolvedValue({ data: true, error: null });
    await checkRateLimit("signup", 5, 60);
    expect(rpcMock).toHaveBeenCalledWith("check_rate_limit", {
      p_key: "ip:1.2.3.4:signup",
      p_limit: 5,
      p_window_seconds: 60,
    });
  });

  it("fails closed through the IP-keyed path when the RPC reports an error", async () => {
    getRequestMock.mockReturnValue(
      requestWith({
        host: "hc.hcroom.workers.dev",
        "cf-connecting-ip": "1.2.3.4",
      }),
    );
    rpcMock.mockResolvedValue({ data: null, error: { message: "db down" } });
    await expect(checkRateLimit("signup", 5, 60)).rejects.toThrow("Rate limit check failed");
  });

  it("falls back to the shared unknown bucket without an IP", async () => {
    getRequestMock.mockReturnValue(requestWith({ host: "localhost:3000" }));
    rpcMock.mockResolvedValue({ data: true, error: null });
    await checkRateLimit("signup", 5, 60);
    expect(rpcMock).toHaveBeenCalledWith("check_rate_limit", {
      p_key: "ip:unknown:signup",
      p_limit: 5,
      p_window_seconds: 60,
    });
  });
});
