import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Content-Security-Policy do site publicado. Só no build: o servidor de desenvolvimento do Vite
// injeta scripts inline. style-src precisa de 'unsafe-inline' porque bibliotecas (ex.: sonner)
// inserem <style> em tempo de execução; scripts continuam restritos ao próprio site.
function contentSecurityPolicy(apiUrl: string | undefined): Plugin {
  const api = apiUrl ? ` ${new URL(apiUrl).origin}` : ''
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self'${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    ],
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), tailwindcss(), contentSecurityPolicy(env.VITE_API_URL)],
    server: {
      port: 5173,
      // Em desenvolvimento a API é acessada pelo mesmo endereço do front-end.
      proxy: {
        '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:8080',
      },
    },
  }
})
