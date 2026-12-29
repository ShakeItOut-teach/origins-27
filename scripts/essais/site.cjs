const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const zlib = require("node:zlib");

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
const COMPRESSED = new Set([".html", ".js", ".css", ".svg", ".webmanifest"]);
const KEPT_BY_BROWSER = "public, max-age=14400, must-revalidate";
const GAME_SERVER = /https:\/\/[a-z]+\.supabase\.co/g;

const readable = (dist, name) => {
  const file = path.join(dist, name);
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
};

const missing = (dist, pathname) => {
  const own = pathname.startsWith("/assets/") ? readable(dist, "assets/404.html") : null;
  return own === null
    ? { status: 200, file: path.join(dist, "index.html"), kept: KEPT_BY_BROWSER }
    : { status: 404, file: own, kept: "no-store" };
};

const FAULTS = {
  coupure: ({ request }) => request.socket.destroy(),
  "coupé en route": ({ request, response, body, headers }) => {
    response.writeHead(200, { ...headers, "Content-Length": body.length });
    response.write(body.subarray(0, body.length >> 1), () => {
      setTimeout(() => request.socket.destroy(), 30);
    });
  },
  "coupé en douce": ({ response, body, headers }) => {
    response.writeHead(200, headers).end(body.subarray(0, body.length >> 1));
  },
  404: ({ response }) => {
    response.writeHead(404, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store" });
    response.end("absent");
  },
  503: ({ response }) => response.writeHead(503).end(),
  "page HTML en 200": ({ response, headers, dist }) => {
    response.writeHead(200, { ...headers, "Content-Type": TYPES[".html"] });
    response.end(fs.readFileSync(path.join(dist, "index.html")));
  },
  "jamais de réponse": () => undefined,
  "erreur du code": ({ response, headers }) => {
    response.writeHead(200, headers).end('throw new Error("essai");');
  },
  "promesse refusée": ({ response, headers }) => {
    response.writeHead(200, headers).end('await Promise.reject(new Error("essai"));');
  },
};

async function serveSite(dist) {
  const rules = {
    gone: null,
    broken: null,
    held: null,
    down: false,
    fault: null,
    policy: null,
    opened: null,
  };
  const asked = [];
  const waiting = [];
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url, "http://127.0.0.1");
    asked.push(pathname);
    if (request.headers["sec-fetch-mode"] === "navigate") rules.opened?.();
    if (rules.down) {
      request.socket.destroy();
      return;
    }
    const answer = () => {
      const file = readable(dist, pathname.slice(1));
      if (rules.fault?.files.test(pathname) === true && file !== null) {
        const headers = {
          "Content-Type": TYPES[path.extname(file)],
          "Cache-Control": KEPT_BY_BROWSER,
        };
        FAULTS[rules.fault.how]({ request, response, body: fs.readFileSync(file), headers, dist });
        return;
      }
      if (rules.broken?.test(pathname) === true || pathname.startsWith("/serveur-coupe")) {
        response.writeHead(503).end();
        return;
      }
      const wanted = pathname === "/" ? "index.html" : decodeURIComponent(pathname.slice(1));
      const own = rules.gone?.test(pathname) === true ? null : readable(dist, wanted);
      const found =
        own === null ? missing(dist, pathname) : { status: 200, file: own, kept: KEPT_BY_BROWSER };
      const { status, kept } = found;
      const kind = path.extname(found.file);
      const isCompressed = COMPRESSED.has(kind);
      response.writeHead(status, {
        "Content-Type": TYPES[kind] ?? "application/octet-stream",
        ...(isCompressed ? { "Content-Encoding": "gzip" } : {}),
        ...(pathname === "/" ? {} : { "Cache-Control": kept }),
        ...(rules.policy === null ? {} : { "Content-Security-Policy": rules.policy }),
      });
      const cut = `http://127.0.0.1:${String(server.address().port)}/serveur-coupe`;
      const raw = fs.readFileSync(found.file);
      const body = kind === ".js" ? raw.toString("utf8").replace(GAME_SERVER, cut) : raw;
      response.end(isCompressed ? zlib.gzipSync(body, { level: 9 }) : body);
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
