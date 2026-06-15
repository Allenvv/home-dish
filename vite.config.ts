import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue()],
  server: {
    host: '0.0.0.0',
    proxy: {
      '/open-data/viewer': {
        target: 'https://howtocook.aiursoft.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/open-data\/viewer/, ''),
      },
    },
  },
})
