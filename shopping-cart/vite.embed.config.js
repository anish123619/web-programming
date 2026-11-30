import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// A second build: one script that your portfolio page can load
export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: 'dist-embed',
    lib: {
      entry: 'src/embed/main.jsx',
      name: 'PortfolioReact',
      formats: ['iife'],
      fileName: () => 'portfolio-react.js',
    },
  },
})