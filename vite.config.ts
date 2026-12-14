import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function collectProjectSourceFiles(rootDir: string): Record<string, string> {
  const result: Record<string, string> = {};
  const ignoredDirs = new Set(['node_modules', 'dist', 'release', '.git', '.aistudio']);
  const ignoredFiles = new Set(['.env', '.env.local', 'package-lock.json']);

  function walk(dir: string, relBase: string) {
    const entries = fs.readdirSync(dir, {withFileTypes: true});
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (ignoredDirs.has(entry.name)) continue;
        const nextRel = relBase ? `${relBase}/${entry.name}` : entry.name;
        if (nextRel === 'public/assets/aistudio') continue;
        walk(path.join(dir, entry.name), nextRel);
      } else if (entry.isFile()) {
        if (ignoredFiles.has(entry.name)) continue;
        const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;
        const fullPath = path.join(dir, entry.name);
        try {
          result[relPath] = fs.readFileSync(fullPath, 'utf-8');
        } catch {
          // Skip unreadable files
        }
      }
    }
  }

  walk(rootDir, '');
  return result;
}

export default defineConfig(() => {
  const virtualId = 'virtual:source-bundle';
  const resolvedVirtualId = '\0' + virtualId;

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'source-bundle-plugin',
        resolveId(id: string) {
          if (id === virtualId) return resolvedVirtualId;
          return undefined;
        },
        load(id: string) {
          if (id === resolvedVirtualId) {
            const files = collectProjectSourceFiles(__dirname);
            return `export const SOURCE_FILES = ${JSON.stringify(files)};`;
          }
          return undefined;
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
