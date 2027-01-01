import { defineConfig } from 'vite';
import { handleDiscordApi } from './server/discord.mjs';

function discordApiPlugin() {
  return {
    name: 'discord-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          next();
          return;
        }
        const handled = await handleDiscordApi(req, res);
        if (!handled) next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          next();
          return;
        }
        const handled = await handleDiscordApi(req, res);
        if (!handled) next();
      });
    }
  };
}

export default defineConfig({
  plugins: [discordApiPlugin()],
  server: {
    host: '127.0.0.1',
    port: 4173
  },
  preview: {
    host: '127.0.0.1',
    port: 4173
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022'
  }
});
