import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCached } from "../src/cached.js";

describe("createCached", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("期限内は同じ Promise を返し、期限が切れたら読み直す", async () => {
    const load = vi.fn(async () => load.mock.calls.length);
    const cached = createCached(load, 1000);
    const first = cached();
    expect(cached()).toBe(first);
    vi.advanceTimersByTime(999);
    expect(await cached()).toBe(1);
    vi.advanceTimersByTime(1);
    expect(await cached()).toBe(2);
  });

  it("失敗は呼び出し元に伝え、次の呼び出しでは期限内でも読み直す", async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce("ok");
    const cached = createCached(load, 1000);
    await expect(cached()).rejects.toThrow("down");
    expect(await cached()).toBe("ok");
  });
});
