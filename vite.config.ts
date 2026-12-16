import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'
import { customerAuthPlugin } from './server/customerAuth.ts'

export default defineConfig(({ mode }) => ({
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
  },
  devtools: {
    apply: 'serve',
    embeddedVisibility: 'hidden',
  },
  plugins: [
    customerAuthPlugin(process.env.VITE_API_BASE_URL ?? loadEnv(mode, process.cwd()).VITE_API_BASE_URL),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
}))
