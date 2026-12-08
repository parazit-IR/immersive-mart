import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@immersive-mart/shared": path.resolve(__dirname, "packages/shared/src/index.ts"),
      "@immersive-mart/design-system": path.resolve(__dirname, "packages/design-system/src/index.ts"),
      "@immersive-mart/three-engine": path.resolve(__dirname, "packages/three-engine/src/index.ts"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    include: [
      "packages/**/*.test.ts",
      "packages/**/*.test.tsx",
      "apps/web/**/*.test.ts",
      "apps/web/**/*.test.tsx",
      "tests/unit/**/*.test.ts",
    ],
  },
});
