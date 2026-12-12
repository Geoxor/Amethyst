import fs from "fs";
import * as mm from "music-metadata";

import type { IMetadata } from "../shared/types.js";

export class Metadata {
  public static async getMetadata(path?: string): Promise<IMetadata | undefined> {
    if (!path) return;
    const [{ common, format }, { size }] = await Promise.all([mm.parseFile(path, { duration: true, estimateDuration: true }), fs.promises.stat(path)]);
    return { common, format, size };
  }
}
