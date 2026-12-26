import { defineConfig } from "vite";

export default defineConfig({
  root: "extension",
  build: {
    lib: {
      name: "NixpkgsTracker",
      entry: "src/content.ts",
      formats: ["iife"],
      fileName: () => "content.js",
    },
  },
});
