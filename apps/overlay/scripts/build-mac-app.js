// macOS test delivery only: package, ad-hoc sign, verify, and preserve the .app in a ZIP.
const fs = require("node:fs/promises");
const path = require("node:path");
const { createRequire } = require("node:module");
const { execFileSync } = require("node:child_process");

function resolveArchitecture(value) {
  if (value !== "arm64" && value !== "x64") {
    throw new Error(`Unsupported Mac architecture: ${value}. Use arm64 or x64.`);
  }
  return value;
}

async function readFirebaseConfig(filename) {
  let source;
  try {
    source = await fs.readFile(filename, "utf8");
  } catch {
    throw new Error(`Missing Firebase configuration: ${filename}. Supply renderer/firebase-config.js before building.`);
  }
  let config;
  try {
    // The existing browser config is an ES module inside this CommonJS package.
    ({ firebaseConfig: config } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`));
  } catch {
    throw new Error("Invalid Firebase configuration: expected a module exporting firebaseConfig.");
  }
  for (const key of ["apiKey", "projectId", "appId", "databaseURL"]) {
    if (!config || typeof config[key] !== "string" || !config[key].trim()) {
      throw new Error(`Invalid Firebase configuration: missing ${key}.`);
    }
  }
  let databaseURL;
  try {
    databaseURL = new URL(config.databaseURL);
  } catch {
    throw new Error("Invalid Firebase configuration: databaseURL must be an HTTPS URL.");
  }
  if (databaseURL.protocol !== "https:") {
    throw new Error("Invalid Firebase configuration: databaseURL must use HTTPS.");
  }
  return config;
}

function validateRuntimeFiles(files) {
  const names = new Set(files.map((name) => name.replace(/^\/+/, "")));
  const required = [
    "main.js", "preload.js", "package.json", "renderer/app.js",
    "renderer/index.html", "renderer/style.css", "renderer/palette.js",
    "renderer/placement.mjs", "renderer/firebase-config.js",
  ];
  for (const filename of required) {
    if (!names.has(filename)) throw new Error(`App archive is missing ${filename}.`);
  }
  if ([...names].some((name) => /\.test\.[cm]?js$/.test(name))) {
    throw new Error("App archive unexpectedly includes development test files.");
  }
}

async function main() {
  const arch = resolveArchitecture(process.argv[2] || process.arch);
  if (process.platform !== "darwin") {
    throw new Error("Mac app signing requires macOS. Run this command on a Mac or use the macOS Test App GitHub Actions workflow.");
  }
  const projectDir = path.resolve(__dirname, "..");
  await readFirebaseConfig(path.join(projectDir, "renderer", "firebase-config.js"));

  const { build, Platform, Arch } = require("electron-builder");
  // Resolve the versions already pinned by electron-builder, without new deps.
  const builderRequire = createRequire(require.resolve("electron-builder"));
  const packagerRequire = createRequire(builderRequire.resolve("app-builder-lib"));
  const { signAsync } = packagerRequire("@electron/osx-sign");
  const { listPackage } = packagerRequire("@electron/asar");
  const pkg = require("../package.json");
  const electronVersion = require("electron/package.json").version;

  await build({
    projectDir,
    targets: Platform.MAC.createTarget("dir", Arch[arch]),
    publish: "never",
    config: { mac: { identity: null, hardenedRuntime: false } },
  });

  const outputDir = path.resolve(projectDir, pkg.build.directories.output);
  const appPath = path.join(outputDir, arch === "x64" ? "mac" : "mac-arm64", `${pkg.build.productName}.app`);
  const archivePath = path.join(appPath, "Contents", "Resources", "app.asar");
  validateRuntimeFiles(listPackage(archivePath));

  // builder 24 does not support identity "-" directly. Its signer does when
  // identity validation is disabled; no Apple Developer certificate is needed.
  await signAsync({
    app: appPath,
    platform: "darwin",
    version: electronVersion,
    identity: "-",
    identityValidation: false,
    preAutoEntitlements: false,
    preEmbedProvisioningProfile: false,
    optionsForFile: () => ({ hardenedRuntime: false, timestamp: "none" }),
  });
  execFileSync("/usr/bin/codesign", ["--verify", "--deep", "--strict", "--verbose=2", appPath], { stdio: "inherit" });

  const zipPath = path.join(outputDir, `${pkg.build.productName}-mac-${arch}.zip`);
  await fs.rm(zipPath, { force: true });
  execFileSync("/usr/bin/ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", appPath, zipPath], { stdio: "inherit" });
  console.log(`Created ad-hoc-signed test app: ${appPath}`);
  console.log(`Send this ZIP to the tester: ${zipPath}`);
  console.log("This test app is not notarized; macOS may require per-app Open Anyway approval.");
}

module.exports = { resolveArchitecture, readFirebaseConfig, validateRuntimeFiles };

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
