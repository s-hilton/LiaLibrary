/* global __dirname */
// Run after `expo export --platform web`. Makes the exported site installable as a home-screen
// app: "Add to Home Screen" on iPhone (or "Install app" on Android) then opens Lore full-screen
// with its own icon, instead of in a browser tab with the address bar.
//
// It writes dist/manifest.webmanifest and adds the matching tags to the <head> of dist/index.html.
// Paths use EXPO_BASE_URL (set by the GitHub Pages build, e.g. /LiaLibrary) so they still resolve
// from a deep link such as /LiaLibrary/book/123.
const fs = require('fs');
const path = require('path');

const dist = path.join(__dirname, '..', 'dist');
const base = (process.env.EXPO_BASE_URL || '').replace(/\/+$/, '');
const at = (file) => `${base}/${file}`;
const BG = '#1C1410';

const manifest = {
  name: 'Lore',
  short_name: 'Lore',
  id: at(''),
  start_url: at(''),
  scope: at(''),
  display: 'standalone',
  orientation: 'portrait',
  background_color: BG,
  theme_color: BG,
  icons: [
    { src: at('icon-192.png'), sizes: '192x192', type: 'image/png' },
    { src: at('icon-512.png'), sizes: '512x512', type: 'image/png' },
    { src: at('icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

const head = [
  `<link rel="manifest" href="${at('manifest.webmanifest')}" />`,
  `<link rel="apple-touch-icon" href="${at('apple-touch-icon.png')}" />`,
  // iOS opens a home-screen bookmark full-screen only with these (older iOS ignores the manifest).
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="Lore" />',
  // The app draws under the status bar (black-translucent), so it fills the screen top to bottom;
  // the top bar keeps its buttons below the clock and notch with the safe-area inset.
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
  `<meta name="theme-color" content="${BG}" />`,
].join('\n    ');

const indexPath = path.join(dist, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `    ${head}\n  </head>`);
  fs.writeFileSync(indexPath, html);
}
console.log(`Home-screen app tags added (base "${base || '/'}").`);
