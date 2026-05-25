import { Plugin } from 'vite';
import app from './server-app.js';

export default function expressPlugin(): Plugin {
  return {
    name: 'vite-plugin-express',
    configureServer(server) {
      // Connect/Express middleware integration
      server.middlewares.use(app);
    }
  };
}
