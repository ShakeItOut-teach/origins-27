const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
const KEPT_BY_BROWSER = "public, max-age=14400, must-revalidate";
const GAME_SERVER = /https:\/\/[a-z]+\.supabase\.co/g;

const readable = (dist, name) => {
  const file = path.join(dist, name);
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
};

async function serveSite(dist) {
  const rules = { gone: null, broken: null, held: null, down: false };
  const asked = [];
  const waiting = [];
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url, "http://127.0.0.1");
    asked.push(pathname);
    if (rules.down) {
      request.socket.destroy();
      return;
    }
    const answer = () => {
      if (rules.broken?.test(pathname) === true || pathname.startsWith("/serveur-coupe")) {
        response.writeHead(503).end();
        return;
      }
      const wanted = pathname === "/" ? "index.html" : decodeURIComponent(pathname.slice(1));
      const gone = rules.gone?.test(pathname) === true;
      const file = (gone ? null : readable(dist, wanted)) ?? path.join(dist, "index.html");
      const kind = path.extname(file);
      response.writeHead(200, {
        "Content-Type": TYPES[kind] ?? "application/octet-stream",
        ...(pathname === "/" ? {} : { "Cache-Control": KEPT_BY_BROWSER }),
      });
      if (kind !== ".js") {
        response.end(fs.readFileSync(file));
        return;
      }
      const cut = `http://127.0.0.1:${String(server.address().port)}/serveur-coupe`;
      response.end(fs.readFileSync(file, "utf8").replace(GAME_SERVER, cut));
    };
    if (rules.held?.test(pathname) === true) waiting.push(answer);
    else answer();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    base: `http://127.0.0.1:${String(server.address().port)}`,
    rules,
    asked,
    release() {
      rules.held = null;
      for (const answer of waiting.splice(0)) answer();
    },
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}

module.exports = { serveSite };
