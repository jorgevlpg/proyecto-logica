import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Modo "estatico" (el que usa el sitio de GitHub Pages): el codigo Python corre en el navegador con Pyodide.
export default defineConfig(({ mode }) => {
  const estatico = mode === "estatico";
  return {
    plugins: [react()],
    base: "./",
    publicDir: estatico ? "publico_estatico" : false,
    define: estatico ? { "import.meta.env.VITE_ESTATICO": JSON.stringify("1") } : {},
    server: { port: 5173 },
    build: {
      outDir: "dist",
      emptyOutDir: true,
      assetsDir: "",
      rollupOptions: { output: { entryFileNames: "app.js", chunkFileNames: "[name].js", assetFileNames: "[name][extname]" } },
    },
  };
});
