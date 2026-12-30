import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./", // works in any folder of a web server
  worker: { format: "es" },
  build: { target: "es2022", chunkSizeWarningLimit: 15_000 },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        // OpenCV is about 10 MB. It must be stored too, or scanning would
        // not work without internet at the range.
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
      },
      manifest: {
        name: "Hoot – Target Log",
        short_name: "Hoot",
        description: "Scan paper targets, score them and see how your shooting develops.",
        display: "standalone",
        background_color: "#eef3ff",
        theme_color: "#2f5fe0",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
});
