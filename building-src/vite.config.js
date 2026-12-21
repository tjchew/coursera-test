import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Served at newlaunch.rsvp/building/ (static files live in /building on the Pages branch)
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "../building", emptyOutDir: true, chunkSizeWarningLimit: 900, target: "es2020" }
});
