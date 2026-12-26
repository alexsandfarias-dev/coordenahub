import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Caminhos relativos: o mesmo build funciona em qualquer conta ou nome de repositório.
export default defineConfig(({ mode }) => ({
  base: "./",
  define: { __VERSAO__: JSON.stringify(JSON.parse(readFileSync("package.json", "utf8")).version) },
  plugins: [react(), tailwindcss(), ...(mode === "previa" ? [viteSingleFile()] : [])],
  build: { outDir: mode === "previa" ? "dist-previa" : mode === "servidor" ? "servidor/web" : "dist", emptyOutDir: true },
  server: { proxy: Object.fromEntries(["/api", "/entrar", "/sair", "/senha", "/admin", "/static"].map((r) => [r, "http://127.0.0.1:8000"])) },
}));
