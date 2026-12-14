import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The public address is not known yet: it comes from the build (VITE_SITE_URL, in the environment or in .env),
// so the share preview is never left out.
const siteUrl = (address: string): Plugin => ({
  name: 'site-url',
  transformIndexHtml: html => html.replaceAll('%SITE_URL%', address.replace(/\/+$/, '')),
});

// Without VITE_APPS_SCRIPT_URL the app asks /exec on its own address, and this sends it to `npm run backend:local`.
// A phone on the same network then needs only the address of this dev server.
const localBackend = { '/exec': { target: 'http://127.0.0.1:8787', changeOrigin: true } };

// A port of its own: Vite's default, 5173, is where other projects on this machine run their dev servers.
const PORT = 5183;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');
  return {
    base: './',
    plugins: [react(), siteUrl(env.VITE_SITE_URL || 'https://volkos-ludoteca.vercel.app')],
    server: { host: '0.0.0.0', port: PORT, strictPort: true, proxy: localBackend },
    preview: { host: '0.0.0.0', port: PORT, strictPort: true, proxy: localBackend },
    resolve: {
      alias: {
        '@': '/src',
      },
    },
  };
});
