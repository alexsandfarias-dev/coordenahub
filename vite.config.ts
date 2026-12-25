import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Caminhos relativos: o mesmo build funciona em qualquer conta ou nome de repositório.
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwindcss(), ...(mode === "previa" ? [viteSingleFile()] : [])],
  build: { outDir: mode === "previa" ? "dist-previa" : "dist" },
}));
