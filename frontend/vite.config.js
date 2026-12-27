// Settings of Vite, the tool that starts and builds the website
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Requests to /api go to Python (api.py)
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});
