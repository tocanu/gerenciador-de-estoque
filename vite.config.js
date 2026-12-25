import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// No desenvolvimento o mesmo servidor responde às telas, com dados separados em dados-dev/.
const localServer = {
  name: 'servidor-local',
  async configureServer(server) {
    const { createHandler, start } = await import(new URL('./server.mjs', import.meta.url).href);
    start(process.env.DATA_DIR || 'dados-dev');
    server.middlewares.use(createHandler({ distDir: 'dist' }));
  },
};

export default defineConfig({
  plugins: [react(), localServer],
  server: { port: 5173, strictPort: true, watch: { ignored: ['**/dados*/**'] } },
});
