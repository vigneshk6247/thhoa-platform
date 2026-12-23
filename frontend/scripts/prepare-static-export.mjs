import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

async function flattenPayloads(routeDirectory, payloadDirectory) {
  let aliasesCreated = 0;

  async function visit(directory) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const sourcePath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        await visit(sourcePath);
        continue;
      }

      if (!entry.isFile() || !entry.name.endsWith(".txt")) {
        continue;
      }

      const relativePath = path
        .relative(payloadDirectory, sourcePath)
        .split(path.sep)
        .join(".");
      const aliasPath = path.join(
        routeDirectory,
        `${path.basename(payloadDirectory)}.${relativePath}`,
      );
      await fs.copyFile(sourcePath, aliasPath);
      aliasesCreated += 1;
    }
  }

  await visit(payloadDirectory);
  return aliasesCreated;
}

async function prepareStaticExport(exportDirectory) {
  const entries = await fs.readdir(exportDirectory, { withFileTypes: true });
  let aliasesCreated = 0;

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const entryPath = path.join(exportDirectory, entry.name);
    if (entry.name.startsWith("__next.")) {
      aliasesCreated += await flattenPayloads(exportDirectory, entryPath);
    } else {
      aliasesCreated += await prepareStaticExport(entryPath);
    }
  }

  return aliasesCreated;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  prepareStaticExport(path.resolve(process.cwd(), "out")).then(
    (aliasesCreated) => {
      console.log(`Created ${aliasesCreated} flat RSC payload aliases.`);
    },
    (error) => {
      console.error("Failed to prepare static export RSC payload aliases.", error);
      process.exitCode = 1;
    },
  );
}

export { prepareStaticExport };
