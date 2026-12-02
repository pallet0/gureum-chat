import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import helpers from "./build-mac-app.js";

test("Mac builds reject architectures that would produce the wrong test app", () => {
  assert.equal(helpers.resolveArchitecture("arm64"), "arm64");
  assert.equal(helpers.resolveArchitecture("x64"), "x64");
  assert.throws(() => helpers.resolveArchitecture("ia32"), /arm64 or x64/);
});

test("a build loads the real exported Firebase config before packaging", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "gureum-mac-config-"));
  try {
    const filename = path.join(dir, "firebase-config.js");
    await writeFile(filename, `export const firebaseConfig = {
      apiKey: "test-key", projectId: "test-project", appId: "test-app",
      databaseURL: "https://test-project.firebaseio.com"
    };`);
    const config = await helpers.readFirebaseConfig(filename);
    assert.equal(config.projectId, "test-project");
    assert.equal(config.databaseURL, "https://test-project.firebaseio.com");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("missing, HTML, and incomplete Firebase configs cannot become test apps", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "gureum-mac-config-"));
  try {
    const filename = path.join(dir, "firebase-config.js");
    await assert.rejects(helpers.readFirebaseConfig(filename), /firebase-config\.js/);
    await writeFile(filename, "<!doctype html><title>Not found</title>");
    await assert.rejects(helpers.readFirebaseConfig(filename), /Firebase configuration/);
    await writeFile(filename, "export const firebaseConfig = { apiKey: 'test-key' };");
    await assert.rejects(helpers.readFirebaseConfig(filename), /projectId/);
    await writeFile(filename, `export const firebaseConfig = {
      apiKey: "test-key", projectId: "test-project", appId: "test-app",
      databaseURL: "http://test-project.firebaseio.com"
    };`);
    await assert.rejects(helpers.readFirebaseConfig(filename), /HTTPS/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

const runtimeFiles = [
  "/main.js", "/preload.js", "/package.json", "/renderer/app.js",
  "/renderer/index.html", "/renderer/style.css", "/renderer/palette.js",
  "/renderer/placement.mjs", "/renderer/firebase-config.js",
];

test("the packaged app must contain its complete runtime including Firebase config", () => {
  assert.doesNotThrow(() => helpers.validateRuntimeFiles(runtimeFiles));
  assert.throws(
    () => helpers.validateRuntimeFiles(runtimeFiles.filter((name) => !name.endsWith("firebase-config.js"))),
    /renderer\/firebase-config\.js/,
  );
});

test("development tests cannot leak into the delivered app archive", () => {
  assert.throws(
    () => helpers.validateRuntimeFiles([...runtimeFiles, "/renderer/placement.test.mjs"]),
    /test files/,
  );
});
