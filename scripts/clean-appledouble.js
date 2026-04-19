#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const root = process.cwd();
let removed = 0;

function removeEntry(entryPath) {
  fs.rmSync(entryPath, { force: true, recursive: true });
  removed += 1;
}

function walk(directory) {
  let entries;

  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);

    if (entry.name.startsWith("._")) {
      removeEntry(entryPath);
      continue;
    }

    if (entry.isDirectory() && !entry.isSymbolicLink()) {
      walk(entryPath);
    }
  }
}

walk(root);

if (removed > 0) {
  console.log(`Removed ${removed} AppleDouble metadata ${removed === 1 ? "entry" : "entries"}.`);
}
