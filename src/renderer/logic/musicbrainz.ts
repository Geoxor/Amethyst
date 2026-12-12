import { MusicBrainzApi } from "musicbrainz-api";

const mbApi = new MusicBrainzApi({
  appName: "Amethyst",
  appVersion: APP_VERSION,
  appContactInfo: "https://github.com/Geoxor/Amethyst",
  requestTimeout: 10_000,
  retryLimit: 5,
});

const quote = (value: string) => `"${value.replace(/[\\"]/g, "\\$&")}"`;

/**
 * Builds a release search in which the artist and the album have to match as a whole.
 * Without the quotes only the first word is tied to its field, and any other word may match anything.
 */
export function buildReleaseQuery(album: string, artist?: string) {
  const release = `release:${quote(album)}`;
  return artist ? `artist:${quote(artist)} AND ${release}` : release;
}

/**
 * @returns The album without a trailing "(Deluxe Edition)" or "[Disc 1]"
 */
export function stripAlbumSuffix(album: string) {
  return album.replace(/\s+(\([^()]*\)|\[[^[\]]*\])\s*$/, "");
}

/**
 * @returns The MusicBrainz release ID of the best match, if there is any
 */
export async function findReleaseId(album: string, artist?: string): Promise<string | undefined> {
  // An edition is often not part of the title on MusicBrainz, so try again without it
  for (const title of new Set([album, stripAlbumSuffix(album)])) {
    const { releases } = await mbApi.search("release", { query: buildReleaseQuery(title, artist), limit: 1 });
    if (releases.length > 0) return releases[0].id;
  }
  return undefined;
}
