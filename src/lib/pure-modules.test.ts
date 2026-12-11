// The specs call the modules under src/lib pure: no `three`, no react-three-fiber, no React (scene-rebuild spec,
// "Scene-values module"; connected-system spec, "Pure space module"). ESLint holds that; these cases pin the rule's
// reach: every src/lib module but a `use*` hook and a test.
import path from "node:path";

import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint({ cwd: path.resolve(__dirname, "../..") });

async function restricted(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.ruleId === "no-restricted-imports").map((m) => m.message);
}

describe("pure modules under src/lib", () => {
  it.each([
    ['import * as THREE from "three";\nexport const x = THREE;\n'],
    ['import { useFrame } from "@react-three/fiber";\nexport const x = useFrame;\n'],
    ['import { useState } from "react";\nexport const x = useState;\n'],
    ['import { createPortal } from "react-dom";\nexport const x = createPortal;\n'],
    ['import { jsx } from "react/jsx-runtime";\nexport const x = jsx;\n'],
    ['import { createRoot } from "react-dom/client";\nexport const x = createRoot;\n'],
  ])("refuse %s", async (code) => {
    expect(await restricted("src/lib/scene/space.ts", code)).toHaveLength(1);
    expect(await restricted("src/lib/neo/day.ts", code)).toHaveLength(1);
    // A name that starts with "use" but is not a hook (`use` then a capital) is a module like any other.
    expect(await restricted("src/lib/neo/userData.ts", code)).toHaveLength(1);
    expect(await restricted("src/lib/neo/usefulness.ts", code)).toHaveLength(1);
  }, 60_000);

  it("leave a use* hook, a test and a component free to import them", async () => {
    const code = 'import { useState } from "react";\nimport * as THREE from "three";\nexport const x = [useState, THREE];\n';
    expect(await restricted("src/lib/scene/useSceneTier.ts", code)).toEqual([]);
    expect(await restricted("src/lib/scene/compressedFit.test.ts", code)).toEqual([]);
    expect(await restricted("src/components/Scene/Earth.tsx", code)).toEqual([]);
  }, 60_000);
});
