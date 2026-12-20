/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// User site (martinytso.github.io) is served from the domain root, so base is "/".
export default defineConfig({
  plugins: [react()],
  base: "/",
  // The three.js scene (~220 kB gzipped) is lazy-loaded after the text renders.
  build: { chunkSizeWarningLimit: 900 },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
  },
});
