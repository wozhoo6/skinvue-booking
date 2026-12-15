import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'

// With VITE_API_URL=/ the app calls its own /api/..., and this forwards those calls to the real API,
// so the browser never makes a cross-origin request and CORS does not apply.
export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxy = {
    '/api': {
      target: env.API_PROXY_TARGET || 'http://localhost:8000',
      changeOrigin: true,
    },
  }

  return {
    plugins: [react()],
    server: { proxy },
    preview: { proxy },
  }
}
