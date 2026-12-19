import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";

vi.mock("@/amethyst.js", () => ({
  amethyst: {},
  favoriteTracks: ref<string[]>([]),
}));

import type { Amethyst } from "@/amethyst.js";
import { MediaSourceType } from "@/logic/MediaSource/index.js";
import { Queue } from "@/logic/queue.js";

function parseDesktopPath(p: string) {
  if (typeof p !== "string") {
    throw new TypeError(`The "path" argument must be of type string. Received ${typeof p}`);
  }
  const sep = Math.max(p.lastIndexOf("/"), p.lastIndexOf("\\"));
  const base = sep >= 0 ? p.slice(sep + 1) : p;
  const dot = base.lastIndexOf(".");
  return {
    base,
    name: dot > 0 ? base.slice(0, dot) : base,
  };
}

describe("Queue savedQueue restoration", () => {
  let originalWindowPath: unknown;

  const mockAmethyst = {
    getCurrentPlatform: () => "desktop",
  } as unknown as Amethyst;

  beforeEach(() => {
    originalWindowPath = (window as any).path;
    (window as any).path = { parse: parseDesktopPath };
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    (window as any).path = originalWindowPath;
  });

  it("migrates legacy string-array queuev2 entries without crashing", async () => {
    localStorage.setItem("queuev2", JSON.stringify([
      "E:\\Music\\track1.flac",
      "E:\\Music\\track2.flac",
    ]));

    const queue = new Queue(mockAmethyst);
    const tracks = queue.getList();

    expect(tracks).toHaveLength(2);
    expect(tracks.map((t) => t.absolutePath)).toEqual([
      "E:\\Music\\track1.flac",
      "E:\\Music\\track2.flac",
    ]);
    expect(tracks.every((t) => t.sourceType === MediaSourceType.Local)).toBe(true);

    await nextTick();
    expect(JSON.parse(localStorage.getItem("queuev2")!)).toEqual([
      { path: "E:\\Music\\track1.flac", type: MediaSourceType.Local },
      { path: "E:\\Music\\track2.flac", type: MediaSourceType.Local },
    ]);
  });

  it("preserves Subsonic and Jellyfin source types and skips malformed entries", () => {
    localStorage.setItem("queuev2", JSON.stringify([
      null,
      "",
      {},
      { path: "" },
      { path: 42 },
      "/music/legacy.flac",
      { path: "https://server/subsonic/1", type: MediaSourceType.Subsonic },
      { path: "https://server/jellyfin/2", type: MediaSourceType.Jellyfin },
    ]));

    const queue = new Queue(mockAmethyst);
    const tracks = queue.getList();

    expect(tracks).toHaveLength(3);
    expect(tracks[0].absolutePath).toBe("/music/legacy.flac");
    expect(tracks[0].sourceType).toBe(MediaSourceType.Local);
    expect(tracks[1].absolutePath).toBe("https://server/subsonic/1");
    expect(tracks[1].sourceType).toBe(MediaSourceType.Subsonic);
    expect(tracks[2].absolutePath).toBe("https://server/jellyfin/2");
    expect(tracks[2].sourceType).toBe(MediaSourceType.Jellyfin);
  });

  it("handles non-array queuev2 payloads without crashing", () => {
    localStorage.setItem("queuev2", JSON.stringify({ corrupted: true }));

    const queue = new Queue(mockAmethyst);

    expect(queue.getList()).toEqual([]);
  });
});
