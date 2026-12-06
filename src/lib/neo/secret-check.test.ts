import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = resolve(import.meta.dirname, "../../..");
const FIXTURE_PATH = resolve(
  import.meta.dirname,
  "__fixtures__/neows-2026-12-06.json"
);
const SNAPSHOT_PATH = resolve(
  import.meta.dirname,
  "snapshot-2026-12-06.json"
);

function collectConfiguredKeys(): string[] {
  const keys = new Set<string>();
  for (const name of ["NASA_API_KEY", "NEXT_PUBLIC_NASA_API_KEY"]) {
    const val = process.env[name]?.trim();
    if (val && val.length >= 8) keys.add(val);
  }

  const envLocalPath = resolve(REPO_ROOT, ".env.local");
  if (existsSync(envLocalPath)) {
    const lines = readFileSync(envLocalPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const match =
        /^\s*(?:NASA_API_KEY|NEXT_PUBLIC_NASA_API_KEY)\s*=\s*(.+?)\s*$/.exec(
          line
        );
      if (!match) continue;
      const raw = match[1].replace(/^["']|["']$/g, "").trim();
      if (raw.length >= 8) keys.add(raw);
    }
  }

  return [...keys];
}

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (entry.isFile() && !/\.test\.[jt]sx?$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("NeoWs fixture and tracked files secret hygiene", () => {
  it("references no NEXT_PUBLIC_-prefixed NASA variable anywhere in src/", () => {
    const srcRoot = resolve(REPO_ROOT, "src");
    const forbiddenPattern = new RegExp("NEXT_PUBLIC_[A-Z0-9_]*NASA", "i");
    const offenders: string[] = [];

    for (const absPath of collectSourceFiles(srcRoot)) {
      const content = readFileSync(absPath, "utf8");
      if (forbiddenPattern.test(content)) {
        offenders.push(absPath.slice(REPO_ROOT.length + 1));
      }
    }

    expect(
      offenders,
      `Found NEXT_PUBLIC_ NASA reference(s) in: ${offenders.join(", ")}`
    ).toEqual([]);
  });

  it("strips links and api_key parameters from the committed NeoWs fixture and snapshot", () => {
    for (const filePath of [FIXTURE_PATH, SNAPSHOT_PATH]) {
      const raw = readFileSync(filePath, "utf8");
      expect(raw).not.toContain("api_key=");
      expect(raw).not.toContain('"links"');
    }
  });

  it("contains no configured NASA API key in the fixture or any git-tracked file", () => {
    const keys = collectConfiguredKeys();
    if (keys.length === 0) {
      return;
    }

    const fixtureText = readFileSync(FIXTURE_PATH, "utf8");
    for (const key of keys) {
      expect(
        fixtureText.includes(key),
        "Committed NeoWs fixture must not contain a NASA API key"
      ).toBe(false);
    }

    const trackedFiles = execFileSync("git", ["ls-files", "-z"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    })
      .split("\0")
      .filter(Boolean);

    for (const relPath of trackedFiles) {
      const absPath = resolve(REPO_ROOT, relPath);
      if (!existsSync(absPath) || !statSync(absPath).isFile()) continue;
      const content = readFileSync(absPath, "utf8");
      for (const key of keys) {
        expect(
          content.includes(key),
          `Tracked file ${relPath} must not contain a NASA API key`
        ).toBe(false);
      }
    }
  });
});
