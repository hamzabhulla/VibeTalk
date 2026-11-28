import { describe, expect, it, vi } from "vitest";
import { THREAD_PREVIEW_BATCH_SIZE, fetchAllThreadPreviews } from "./thread-previews";

type Preview = { room_id: string };

function ids(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `room-${i}`);
}

describe("fetchAllThreadPreviews", () => {
  it("caps batches at 100 room ids", () => {
    expect(THREAD_PREVIEW_BATCH_SIZE).toBe(100);
  });

  it("returns an empty list without calling the fetcher", async () => {
    const fetchOne = vi.fn(async (): Promise<Preview[]> => []);
    expect(await fetchAllThreadPreviews(fetchOne, [])).toEqual([]);
    expect(fetchOne).not.toHaveBeenCalled();
  });

  it("fetches up to 100 ids in a single batch", async () => {
    const fetchOne = vi.fn(async (roomIds: string[]): Promise<Preview[]> =>
      roomIds.map((id) => ({ room_id: id })),
    );
    const result = await fetchAllThreadPreviews(fetchOne, ids(100));
    expect(fetchOne).toHaveBeenCalledTimes(1);
    expect(fetchOne).toHaveBeenCalledWith(ids(100));
    expect(result).toEqual(ids(100).map((id) => ({ room_id: id })));
  });

  it("splits 250 ids into batches of 100, 100 and 50, in input order", async () => {
    const seen: string[][] = [];
    const fetchOne = vi.fn(async (roomIds: string[]): Promise<Preview[]> => {
      seen.push(roomIds);
      return roomIds.map((id) => ({ room_id: id }));
    });
    const input = ids(250);
    const result = await fetchAllThreadPreviews(fetchOne, input);
    expect(seen).toEqual([input.slice(0, 100), input.slice(100, 200), input.slice(200)]);
    expect(result.map((preview) => preview.room_id)).toEqual(input);
  });

  it("splits 101 ids into a full batch and a batch of one", async () => {
    const fetchOne = vi.fn(async (roomIds: string[]): Promise<Preview[]> =>
      roomIds.map((id) => ({ room_id: id })),
    );
    const result = await fetchAllThreadPreviews(fetchOne, ids(101));
    expect(fetchOne).toHaveBeenCalledTimes(2);
    expect(fetchOne).toHaveBeenNthCalledWith(1, ids(100));
    expect(fetchOne).toHaveBeenNthCalledWith(2, ["room-100"]);
    expect(result).toHaveLength(101);
  });

  it("fails fast: a failed batch rejects the whole fetch", async () => {
    const fetchOne = vi.fn(async (roomIds: string[]): Promise<Preview[]> => {
      if (roomIds[0] === "room-100") throw new Error("batch failed");
      return roomIds.map((id) => ({ room_id: id }));
    });
    await expect(fetchAllThreadPreviews(fetchOne, ids(250))).rejects.toThrow("batch failed");
    // The third batch is never attempted after the second fails.
    expect(fetchOne).toHaveBeenCalledTimes(2);
  });
});
