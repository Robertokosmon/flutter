import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// O build gera um único dist/index.html (atlas embutido), que abre com duplo clique.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 4000 },
});
