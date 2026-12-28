import { describe, expect, it } from "vitest";

import type { FolderScanFs } from "./folderScan.js";
import { scanFolderForAudioFiles } from "./folderScan.js";

describe("scanFolderForAudioFiles", () => {
  it("skips symlink loops and broken symlinks while scanning nested folders", async () => {
    const tree: Record<string, string[]> = {
      "/music": ["a.flac", "sub"],
      "/music/sub": ["b.mp3", "notes.txt", "loop-to-parent", "broken-link", "linked.flac"],
    };

    const fsMock: FolderScanFs = {
      readdir: async (dir: string) => {
        const entries = tree[dir];
        if (!entries) throw new Error("ENOENT");
        return entries;
      },
      lstat: async (p: string) => {
        if (p.endsWith("broken-link")) throw new Error("ENOENT");
        const isSym = p.endsWith("loop-to-parent") || p.endsWith("linked.flac");
        const isDir = !isSym && p in tree;
        return {
          isSymbolicLink: () => isSym,
          isDirectory: () => isDir,
          isFile: () => !isSym && !isDir,
        };
      },
    };

    const joinPath = (...parts: string[]) => parts.join("/");
    const found = await scanFolderForAudioFiles("/music", fsMock, joinPath, [".flac", ".mp3"]);
    expect(found).toEqual(["/music/a.flac", "/music/sub/b.mp3"]);
  });
});
