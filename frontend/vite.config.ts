import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const path = id.replaceAll('\\', '/')
          if (path.includes('/node_modules/@supabase/')) return 'supabase'
          if (path.includes('/node_modules/framer-motion/')) return 'motion'
          if (path.includes('/node_modules/lucide-react/')) return 'icons'
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(path)) return 'react-vendor'
        },
      },
    },
  },
})
