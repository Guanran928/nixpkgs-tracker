import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => {
  const popup = mode === "popup";

  return {
    root: "extension",
    plugins: [react(), ...(popup ? [tailwindcss()] : [])],
    resolve: {
      alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
    },
    publicDir: popup ? false : "public",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      outDir: "dist-shadcn",
      // The content script has to be standalone. The popup and background
      // are modules and can share chunks in their own build.
      ...(popup
        ? {
            emptyOutDir: false,
            modulePreload: false,
            rolldownOptions: {
              input: {
                popup: "extension/popup.html",
                background: "extension/src/background.ts",
              },
              output: {
                entryFileNames: "[name].js",
              },
            },
          }
        : {
            lib: {
              name: "NixpkgsTracker",
              entry: "src/content.tsx",
              formats: ["iife"],
              fileName: () => "content.js",
            },
          }),
    },
  };
});
