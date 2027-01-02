import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // One stylesheet: pages share classes, so splitting CSS would change the cascade
    cssCodeSplit: false,
  },
  server: {
    port: 5174,
  },
})
