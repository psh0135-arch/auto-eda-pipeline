import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages deploys to /<repo-name>/ — set VITE_BASE_PATH in CI.
// Netlify deploys to root → base stays "/".
const base = process.env.VITE_BASE_PATH ?? "/";

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:8000", changeOrigin: true },
      "/health": { target: "http://localhost:8000", changeOrigin: true },
    },
  },
  preview: {
    port: 4174,
  },
});
