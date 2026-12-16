import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
export default defineConfig({
  base: "./",
  plugins: [react()],
  optimizeDeps: {
    include: ["wink-nlp", "wink-eng-lite-web-model", "mammoth", "pdfjs-dist"],
  },
  build: { target: "esnext", outDir: "build" },
  server: { port: 3000 },
});
