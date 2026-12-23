import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { prepareStaticExport } from "./prepare-static-export.mjs";

test("creates flat aliases for nested RSC payloads", async (t) => {
  const exportDirectory = await fs.mkdtemp(
    path.join(os.tmpdir(), "tnhoa-static-export-"),
  );
  t.after(() => fs.rm(exportDirectory, { recursive: true, force: true }));

  const aboutPayload = path.join(
    exportDirectory,
    "about",
    "__next.about",
    "__PAGE__.txt",
  );
  const registrationPayload = path.join(
    exportDirectory,
    "membership",
    "register",
    "__next.membership",
    "register",
    "__PAGE__.txt",
  );
  await fs.mkdir(path.dirname(aboutPayload), { recursive: true });
  await fs.mkdir(path.dirname(registrationPayload), { recursive: true });
  await fs.writeFile(aboutPayload, "about payload");
  await fs.writeFile(registrationPayload, "registration payload");

  assert.equal(await prepareStaticExport(exportDirectory), 2);
  assert.equal(
    await fs.readFile(
      path.join(exportDirectory, "about", "__next.about.__PAGE__.txt"),
      "utf8",
    ),
    "about payload",
  );
  assert.equal(
    await fs.readFile(
      path.join(
        exportDirectory,
        "membership",
        "register",
        "__next.membership.register.__PAGE__.txt",
      ),
      "utf8",
    ),
    "registration payload",
  );
  assert.equal(await fs.readFile(aboutPayload, "utf8"), "about payload");
  assert.equal(await fs.readFile(registrationPayload, "utf8"), "registration payload");
});
