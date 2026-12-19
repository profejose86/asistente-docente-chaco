// Vista local de diseño. Reutiliza los casilleros y el PDF oficial, sin datos reales.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('./dev-server.cjs');
function createPreviewServer() {
  const assets = createServer().listeners('request')[0];
  return http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/' || pathname === '/revision-dj01') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(path.join(__dirname, 'dj01-revision-preview.html')));
    }
    assets(req, res);
  });
}
if (require.main === module) {
  createPreviewServer().listen(8772, '127.0.0.1', () => console.log('Vista local: http://127.0.0.1:8772/revision-dj01'));
}
module.exports = { createPreviewServer };
