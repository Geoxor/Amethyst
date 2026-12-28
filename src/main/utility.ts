import { createHash } from "node:crypto";

import * as fs from "fs";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

export const __filename = fileURLToPath(import.meta.url);
export const __dirname = dirname(__filename);

export const md5 = (data: string) => {
  return createHash("md5")
    .update(data)
    .digest("hex");
};

export function scanFolderSync(
  inputPath: string,
  filters: { extensions: string[] }[],
): string[] {
  const result: string[] = [];
  const visited = new Set<string>();

  function recurse(currentPath: string): void {
    let realPath: string;
    try {
      realPath = fs.realpathSync(currentPath);
    }
    catch {
      return;
    }
    if (visited.has(realPath)) return;
    visited.add(realPath);

    let files: string[];
    try {
      files = fs.readdirSync(currentPath);
    }
    catch {
      return;
    }

    for (const file of files) {
      const filePath = path.join(currentPath, file);
      let stat: fs.Stats;
      try {
        stat = fs.lstatSync(filePath);
      }
      catch {
        continue;
      }

      if (stat.isSymbolicLink()) continue;

      if (stat.isDirectory()) {
        recurse(filePath);
      }
      else if (stat.isFile()) {
        if (
          filters.some((filter) =>
            filter.extensions.some((ext) => file.endsWith(`.${ext}`)),
          )
        ) {
          result.push(filePath);
        }
      }
    }
  }

  recurse(inputPath);
  return result;
}
