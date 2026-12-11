import { execFileSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * macOS and Windows treat `SceneLights` and `sceneLights` as one file, so a repo that
 * tracks both builds on Linux and breaks on the Mac (TS1149). Chores 02.
 */
const MODULE_EXT = /\.(?:[cm]?[jt]sx?)$/;

function findNameCollisions(paths: readonly string[]): string[] {
  const exact = new Map<string, string[]>();
  const modules = new Map<string, string[]>();
  for (const p of paths) {
    const lower = p.toLowerCase();
    exact.set(lower, [...(exact.get(lower) ?? []), p]);
    if (MODULE_EXT.test(p)) {
      // Same folder, same name apart from case and extension: `./name` is ambiguous.
      const key = path.join(path.dirname(lower), path.basename(lower).replace(MODULE_EXT, ""));
      modules.set(key, [...(modules.get(key) ?? []), p]);
    }
  }
  const groups = [...exact.values(), ...modules.values()].filter((g) => g.length > 1);
  return [...new Set(groups.map((g) => [...new Set(g)].sort().join("  <->  ")))];
}

describe("findNameCollisions", () => {
  it("flags paths that differ only in case", () => {
    expect(findNameCollisions(["a/Foo.md", "a/foo.md"])).toHaveLength(1);
  });

  it("flags two modules in a folder that differ only in case and extension", () => {
    expect(findNameCollisions(["a/SceneLights.tsx", "a/sceneLights.ts"])).toHaveLength(1);
  });

  it("leaves a module and its test, and same names in different folders, alone", () => {
    expect(
      findNameCollisions(["a/foo.ts", "a/foo.test.ts", "b/foo.ts", "a/foo.md", "a/foo.json"]),
    ).toEqual([]);
  });
});

describe("tracked files", () => {
  it("have no two paths that differ only in case", () => {
    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
      .split("\n")
      .filter(Boolean);
    expect(findNameCollisions(tracked)).toEqual([]);
  });
});
