import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import search from "./api/tmdb/search.js";
import details from "./api/tmdb/details.js";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "TMDB_");
  const apiKey = process.env.TMDB_API_KEY || env.TMDB_API_KEY;
  function mountMovieApi(server) {
    for (const [path, handler] of [["search", search], ["details", details]]) {
      server.middlewares.use(`/api/tmdb/${path}`, (req, res) => {
        req.query = Object.fromEntries(new URL(req.url, "http://localhost").searchParams);
        res.status = code => { res.statusCode = code; return res; };
        res.json = data => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
        };
        handler(req, res, apiKey);
      });
    }
  }
  return {
    plugins: [
      react(),
      { name: "tmdb-proxy", configureServer: mountMovieApi, configurePreviewServer: mountMovieApi },
    ],
    server: {
      port: 5173,
      proxy: {
        '/api/auth': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
        '/api/media': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
        '/api/users': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
