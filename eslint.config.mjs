import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

// The specs call the src/lib modules pure (scene-rebuild "Scene-values module", connected-system "Pure space
// module"): no three, no react-three-fiber, no React. A hook (`use` then a capital: useSceneTier, not userData) and a
// test may import them.
const pureModules = {
  files: ["src/lib/**/*.{ts,tsx}"],
  ignores: ["src/lib/**/use[A-Z]*.{ts,tsx}", "src/lib/**/*.test.{ts,tsx}"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        paths: [
          { name: "three", message: "src/lib modules are pure: draw in src/components/Scene." },
          { name: "react", message: "src/lib modules are pure: put React in a use* hook or a component." },
          { name: "react-dom", message: "src/lib modules are pure: put React in a use* hook or a component." },
        ],
        patterns: [
          { group: ["three/*", "@react-three/*"], message: "src/lib modules are pure: draw in src/components/Scene." },
          { group: ["react/*", "react-dom/*"], message: "src/lib modules are pure: put React in a use* hook or a component." },
        ],
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  pureModules,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".agents/**",
  ]),
]);

export default eslintConfig;
