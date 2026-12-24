import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import os from "node:os";
import path from "node:path";

// base "./" keeps every asset path relative, so the built site works from any
// folder, including a GitHub Pages project URL (user.github.io/REPS-S/).
//
// Local builds go outside the project: it lives in OneDrive, and OneDrive turns
// a build folder that is deleted and rewritten in quick succession into
// "assets 2" / "data 2" conflict copies, which breaks the site. CI (GitHub
// Actions sets CI=true) builds to dist/ as usual.
const outDir = process.env.CI ? "dist" : path.join(os.tmpdir(), "reps-s-web-dist");

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir, emptyOutDir: true },
});
