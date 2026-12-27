import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/** Só o que o sistema usa pode carregar. Fora da lista, o navegador bloqueia: é a defesa contra código injetado. */
const CSP = ["default-src 'none'", "script-src 'self' https://apis.google.com https://www.gstatic.com", "style-src 'self' 'unsafe-inline'", "font-src 'self' data:", "img-src 'self' data: blob: https://www.google.com https://*.gstatic.com", "worker-src 'self'",
  "connect-src 'self' https://*.googleapis.com https://apis.google.com", "frame-src https://coordenahub-695e3.firebaseapp.com https://accounts.google.com https://apis.google.com", "base-uri 'none'", "form-action 'self'", "object-src 'none'"].join("; ");
const politica = { name: "csp", apply: "build" as const, transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" as const }] };

// Caminhos relativos: o mesmo build funciona em qualquer conta ou nome de repositório.
export default defineConfig(({ mode }) => ({
  base: "./",
  define: { __VERSAO__: JSON.stringify(JSON.parse(readFileSync("package.json", "utf8")).version) },
  plugins: [react(), tailwindcss(), ...(mode === "previa" ? [viteSingleFile()] : mode === "production" ? [politica] : [])],
  build: { outDir: mode === "previa" ? "dist-previa" : mode === "servidor" ? "servidor/web" : "dist", emptyOutDir: true },
  server: { proxy: Object.fromEntries(["/api", "/entrar", "/sair", "/senha", "/admin", "/static"].map((r) => [r, "http://127.0.0.1:8000"])) },
}));
