import { defineConfig } from 'astro/config';
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

// Astro also copies the full-size originals of gallery photos into dist/_astro/. Drop the ones no page links to.
const pruneUnusedImages = {
  name: 'prune-unused-images',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir);
      const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
      const all = walk(root);
      const text = all.filter((f) => /\.(html|css|js|mjs|json|xml|txt)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
      for (const f of all) {
        if (!f.startsWith(join(root, '_astro')) || !/\.(jpe?g|png|webp|avif|gif)$/i.test(f)) continue;
        const name = f.slice(join(root, '_astro').length + 1);
        if (!text.includes(name) && !text.includes(encodeURI(name))) rmSync(f);
      }
    },
  },
};

const devBranch = {
  name: 'dev-branch',
  config(_, { command }) {
    if (command !== 'serve') return;
    let branch = '';
    try { branch = execSync('git rev-parse --abbrev-ref HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
    return { define: { __GARDEN_BRANCH__: JSON.stringify(branch) } };
  },
};

export default defineConfig({
  site: 'https://vildursn.github.io',
  integrations: [pruneUnusedImages],
  vite: { plugins: [devBranch] },
});
