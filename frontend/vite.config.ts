import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8787",
    },
    watch: {
      // WSL2からは /mnt/d が 9p(DrvFs)マウントのため inotify が効かない。ポーリングで代替する。
      usePolling: true,
      interval: 300,
    },
  },
  build: {
    outDir: "dist",
  },
});
