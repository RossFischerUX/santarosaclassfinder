import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import classFinderSite from './tools/site-plugin.mjs';

export default defineConfig({
  plugins: [classFinderSite({ dataDir: process.env.CLASS_FINDER_DATA_DIR }), react()],
  // public/ holds only static site files; class data comes from data/ through the plugin.
  publicDir: 'public',
});
