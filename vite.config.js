import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    minify: "terser"
  },
  server: {
    port: 3000,
    open: true,
    proxy: {
      "/api/currents": {
        target: "https://api.currentsapi.services",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/currents/, "")
      },
      "/api/newsdata": {
        target: "https://newsdata.io",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/newsdata/, "")
      },
      "/api/gnews": {
        target: "https://gnews.io",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gnews/, "")
      },
      "/api/worldnews": {
        target: "https://api.worldnewsapi.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/worldnews/, "")
      },
      "/api/newsapi": {
        target: "https://newsapi.org",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/newsapi/, "")
      }
    }
  }
});


