import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { pathToFileURL } from "node:url";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: true,
    port: 5173,
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/backend/**"] },
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), {
    name: "local-express-api",
    async configureServer(server) {
      const appUrl = pathToFileURL(path.resolve(server.config.root, "backend/app.js"));
      const { default: app } = await import(appUrl.href);
      server.middlewares.use((req, res, next) => {
        if (/^\/(api|static)(?:\/|$)/.test(req.url ?? "")) app(req, res, next);
        else next();
      });
    },
  }],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
