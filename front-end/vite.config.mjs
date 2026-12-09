import { defineConfig, loadEnv, transformWithEsbuild } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Preserve the existing Render configuration. Only explicitly public React
  // variables are exposed to browser code; backend secrets are never injected.
  const env = loadEnv(mode, process.cwd(), 'REACT_APP_');
  const publicKeys = ['REACT_APP_CLERK_PUBLISHABLE_KEY', 'REACT_APP_API_BASE_URL', 'REACT_APP_PORTAL_ADMIN_ONLY', 'REACT_APP_APPLICATION_FORM'];
  const publicEnv = Object.fromEntries(publicKeys.map(key => [key, env[key] || '']));
  return {
    plugins: [
      {
        name: 'jsx-in-existing-js-files',
        enforce: 'pre',
        async transform(code, id) {
          if (/\/src\/.*\.js$/.test(id)) return transformWithEsbuild(code, id, { loader: 'jsx', jsx: 'automatic' });
        },
      },
      react(),
    ],
    define: Object.fromEntries(Object.entries(publicEnv).map(([key, value]) => [`process.env.${key}`, JSON.stringify(value)])),
    optimizeDeps: { esbuildOptions: { loader: { '.js': 'jsx' } } },
    build: { outDir: 'build' },
  };
});
