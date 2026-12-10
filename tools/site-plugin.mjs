// Vite plugin for Class Finder:
// - writes src/styles/tokens.css from design/tokens.json before dev and build
// - serves data/terms.json and data/<term>.json at /data/ in dev
// - copies only those files into dist/data/ at build time, so the data lives once in the repo
//   (data/), and data/details and data/raw are never published.
// - copies dist/index.html to dist/404.html: Vercel serves it, with a 404 status, for any address
//   vercel.json doesn't rewrite to the app, and the app then shows its Page not found screen.
import { copyFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { writeTokensCss } from './tokens.mjs';

const PUBLIC_FILE = /^\/data\/(terms|\d{6})\.json$/;

export function publishedDataFiles(termsIndex) {
  return ['terms.json', ...termsIndex.terms.map((t) => t.file)];
}

// dataDir can point at fixtures (CLASS_FINDER_DATA_DIR) to preview stale or broken data locally.
export default function classFinderSite({ root = process.cwd(), dataDir: dataDirOption } = {}) {
  const dataDir = resolve(root, dataDirOption || 'data');
  const tokensSrc = resolve(root, 'design/tokens.json');
  const tokensOut = resolve(root, 'src/styles/tokens.css');

  return {
    name: 'class-finder-site',
    buildStart() {
      writeTokensCss(tokensSrc, tokensOut);
      this.addWatchFile(tokensSrc);
    },
    configureServer(server) {
      server.watcher.add(tokensSrc);
      server.watcher.on('change', (file) => {
        if (file === tokensSrc) writeTokensCss(tokensSrc, tokensOut);
      });
      server.middlewares.use((req, res, next) => {
        const path = (req.url || '').split('?')[0];
        if (!PUBLIC_FILE.test(path)) return next();
        const file = resolve(dataDir, path.slice('/data/'.length));
        if (!existsSync(file)) {
          res.statusCode = 404;
          return res.end('Not found');
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      const index = JSON.parse(readFileSync(resolve(dataDir, 'terms.json'), 'utf8'));
      for (const name of publishedDataFiles(index)) {
        this.emitFile({ type: 'asset', fileName: `data/${name}`, source: readFileSync(resolve(dataDir, name)) });
      }
    },
    writeBundle(options) {
      const out = options.dir || resolve(root, 'dist');
      if (existsSync(resolve(out, 'index.html'))) copyFileSync(resolve(out, 'index.html'), resolve(out, '404.html'));
    },
  };
}
