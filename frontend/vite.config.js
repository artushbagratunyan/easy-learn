import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command, mode }) => {
  if (command === "build" && mode === "fixtures") {
    throw new Error("Fixture mode is development-only; use a normal production build.");
  }
  return {
  // Lazy learning runtimes must be in the initial optimizer graph. Discovering
  // one after editing starts otherwise forces a dev-page reload and loses code.
  optimizeDeps: { include: ['acorn', '@lezer/python'] },
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        configure(proxy) {
          proxy.on("proxyReq", (proxyReq, req) => {
            // Django sees the proxy target as Host. Translate only a request
            // from this Vite origin; preserve foreign Origins for CSRF checks.
            if (req.headers.origin === `http://${req.headers.host}`) {
              proxyReq.setHeader("Origin", "http://127.0.0.1:8000");
            }
          });
        },
      },
    },
  },
  };
});
