/// <reference types="vitest/config" />
import { defineConfig } from 'vite'

export default defineConfig({
  build: { target: 'es2022', assetsInlineLimit: 0 },
  server: { port: 4173 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] }
})
