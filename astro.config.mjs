import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";

const rendererSrcDir =
  process.env.DIAGRAMAESTRO_RENDERER_SRC_DIR ?? fileURLToPath(new URL("./src", import.meta.url));
const outDir = process.env.DIAGRAMAESTRO_OUTPUT_DIR ?? "./.diagramaestro/dist";
const cacheDir = process.env.DIAGRAMAESTRO_CACHE_DIR ?? "./.astro";

export default defineConfig({
  output: "static",
  srcDir: rendererSrcDir,
  outDir,
  cacheDir,
  integrations: [],
  build: {
    format: "directory",
    inlineStylesheets: "auto"
  },
  vite: {
    cacheDir: process.env.DIAGRAMAESTRO_VITE_CACHE_DIR,
    resolve: {
      preserveSymlinks: false
    }
  }
});
