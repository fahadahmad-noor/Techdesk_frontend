import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    // Windows host -> Docker container bind mounts don't deliver native filesystem events, so
    // Vite's watcher never sees host edits and HMR silently no-ops (you'd have to restart the
    // container to pick up a change). Polling makes the watcher detect edits inside the mount.
    // Harmless for `npm run dev` on the host; the small poll cost is worth reliable hot-reload.
    watch: { usePolling: true, interval: 300 },
    // Defaults to localhost for `npm run dev` on the host; Docker Compose overrides this via
    // VITE_API_PROXY_TARGET since "localhost" inside the frontend container would refer to
    // itself, not the api-gateway container.
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
