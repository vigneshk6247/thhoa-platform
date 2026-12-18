const fs = require("node:fs");
const path = require("node:path");

const backendRoot = path.resolve(__dirname, "..");
const distRoot = path.join(backendRoot, "dist");
const artifactRoot = path.join(distRoot, "backend");

fs.rmSync(distRoot, { recursive: true, force: true });
fs.mkdirSync(artifactRoot, { recursive: true });

for (const directory of ["src", "uploads"]) {
  fs.cpSync(path.join(backendRoot, directory), path.join(artifactRoot, directory), {
    recursive: true,
    filter(source) {
      const relative = path.relative(path.join(backendRoot, directory), source);
      if (!relative) return true;
      if (directory === "uploads") {
        if (fs.statSync(source).isDirectory()) return true;
        return path.basename(source) === ".gitkeep" || path.basename(source) === ".gitignore";
      }
      return !source.includes(`${path.sep}node_modules${path.sep}`);
    },
  });
}

for (const file of [
  "package.json",
  "package-lock.json",
  "openapi.yaml",
  "README.md",
  ".env.example",
]) {
  fs.copyFileSync(path.join(backendRoot, file), path.join(artifactRoot, file));
}

fs.mkdirSync(path.join(artifactRoot, "storage", "private"), { recursive: true });

console.log(`Deployment build created at ${artifactRoot}`);
