import { defineConfig } from "vite";
import baseConfig from "./vite.config.js";

// Keep the standard same-origin /api proxy with its existing Origin checks.
export default defineConfig((env) => {
  const base = baseConfig(env);
  const host = process.env.EASY_DEMO_HOST || "";
  return {
    ...base,
    preview: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
      allowedHosts: host ? [host] : [],
      proxy: base.server.proxy,
    },
  };
});
