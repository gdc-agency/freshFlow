import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), missingImageFallback()],
});

function missingImageFallback(): Plugin {
  const exts = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".avif"]);
  const VIRTUAL_PREFIX = "\0missing-asset:";

  const placeholderSvg = (label: string) => {
    const safe = label.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1f2937"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#g)"/>
  <rect x="24" y="24" width="752" height="402" rx="16" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.12)"/>
  <g fill="rgba(255,255,255,0.72)" font-family="ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Arial" text-anchor="middle">
    <text x="400" y="210" font-size="28">Missing image</text>
    <text x="400" y="252" font-size="16" opacity="0.9">${safe}</text>
  </g>
</svg>`;
  };

  const toDataUrl = (svg: string) =>
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  return {
    name: "missing-image-fallback",
    enforce: "pre",
    resolveId(source, importer) {
      if (!importer) return null;
      if (!source) return null;

      // Only handle relative image imports.
      if (!source.startsWith(".")) return null;

      const ext = path.extname(source).toLowerCase();
      if (!exts.has(ext)) return null;

      const importerPath = importer.split("?")[0];
      const resolved = path.resolve(path.dirname(importerPath), source);

      if (fs.existsSync(resolved)) return null;

      // Vite expects an id; returning a virtual module keeps the app running.
      return `${VIRTUAL_PREFIX}${resolved}`;
    },
    load(id) {
      if (!id.startsWith(VIRTUAL_PREFIX)) return null;
      const missingPath = id.slice(VIRTUAL_PREFIX.length);
      const label = path
        .relative(process.cwd(), missingPath)
        .replaceAll("\\", "/");
      const url = toDataUrl(placeholderSvg(label));
      return `export default ${JSON.stringify(url)};`;
    },
  };
}
