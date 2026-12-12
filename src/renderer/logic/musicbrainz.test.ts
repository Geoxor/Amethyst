import { expect, test } from "vitest";

import { buildReleaseQuery, stripAlbumSuffix } from "./musicbrainz.js";

test("should quote the artist and the album", () => {
  expect(buildReleaseQuery("Black One", "Sunn O)))")).toBe("artist:\"Sunn O)))\" AND release:\"Black One\"");
  expect(buildReleaseQuery("Third")).toBe("release:\"Third\"");
});

test("should escape quotes and backslashes", () => {
  expect(buildReleaseQuery("\"Heroes\"", "A\\B")).toBe("artist:\"A\\\\B\" AND release:\"\\\"Heroes\\\"\"");
});

test("should strip only a trailing suffix", () => {
  expect(stripAlbumSuffix("Kind of Blue (Legacy Edition)")).toBe("Kind of Blue");
  expect(stripAlbumSuffix("Mellon Collie [Disc 1]")).toBe("Mellon Collie");
  expect(stripAlbumSuffix("(What's the Story) Morning Glory?")).toBe("(What's the Story) Morning Glory?");
  expect(stripAlbumSuffix("( )")).toBe("( )");
});
