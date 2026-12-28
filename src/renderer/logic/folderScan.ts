export interface FolderScanFs {
  readdir: (path: string) => Promise<string[]>;
  lstat: (path: string) => Promise<{
    isSymbolicLink: () => boolean;
    isDirectory: () => boolean;
    isFile: () => boolean;
  }>;
}

export async function scanFolderForAudioFiles(
  rootPath: string,
  fsApi: FolderScanFs,
  joinPath: (...parts: string[]) => string,
  allowedExtensions: readonly string[],
): Promise<string[]> {
  let files: string[];
  try {
    files = await fsApi.readdir(rootPath);
  }
  catch {
    return [];
  }

  const result: string[] = [];

  for (const file of files) {
    const fullPath = joinPath(rootPath, file);
    try {
      const stat = await fsApi.lstat(fullPath);
      if (stat.isSymbolicLink()) continue;

      if (stat.isDirectory()) {
        result.push(...await scanFolderForAudioFiles(fullPath, fsApi, joinPath, allowedExtensions));
      }
      else if (stat.isFile() && allowedExtensions.some((ext) => file.endsWith(ext))) {
        result.push(fullPath);
      }
    }
    catch {
      continue;
    }
  }

  return result;
}
