import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The React dev server runs on port 5173 and proxies /api to the Flask
// backend on port 5000, so both run together on the same PC.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:5000",
    },
  },
});
