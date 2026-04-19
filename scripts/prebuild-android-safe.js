#!/usr/bin/env node

const { spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = process.cwd();
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "blr-auto-meter-android-"));

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || root,
    env: {
      ...process.env,
      ...options.env,
    },
    stdio: "inherit",
  });

  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

try {
  run("rsync", [
    "-a",
    "--delete",
    "--exclude",
    "._*",
    "--exclude",
    ".expo",
    "--exclude",
    ".git",
    "--exclude",
    "android",
    "--exclude",
    "dist",
    "--exclude",
    "ios",
    "--exclude",
    "node_modules",
    `${root}/`,
    `${tempRoot}/`,
  ]);

  const nodeModulesPath = path.join(root, "node_modules");
  if (fs.existsSync(nodeModulesPath)) {
    fs.symlinkSync(nodeModulesPath, path.join(tempRoot, "node_modules"), "dir");
  }

  run("npx", ["expo", "prebuild", "--platform", "android", "--clean", "--no-install"], {
    cwd: tempRoot,
    env: {
      CI: "1",
      COPYFILE_DISABLE: "1",
    },
  });

  run("node", [path.join(root, "scripts", "patch-android-appledouble.js"), tempRoot]);

  run("rsync", [
    "-a",
    "--delete",
    "--exclude",
    "._*",
    `${path.join(tempRoot, "android")}/`,
    `${path.join(root, "android")}/`,
  ]);
} finally {
  fs.rmSync(tempRoot, { force: true, recursive: true });
}
