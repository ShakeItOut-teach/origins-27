// Pilote un navigateur sans fenêtre (Edge ou Chrome déjà installé) par son port de débogage.
// Aucune bibliothèque : Node sait parler WebSocket. Sert à capturer le vrai jeu pour la vidéo.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const CANDIDATES = [
  process.env.O27_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function versionAt(port) {
  try {
    return await (await fetch(`http://127.0.0.1:${String(port)}/json/version`)).json();
  } catch {
    return null;
  }
}

async function connect(port) {
  let info = await versionAt(port);
  for (let attempt = 1; attempt < 60 && info === null; attempt++) {
    await sleep(250);
    info = await versionAt(port);
  }
  if (info === null) throw new Error("Le navigateur ne répond pas sur son port de débogage.");
  const socket = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("Connexion au navigateur refusée."));
  });
  return socket;
}

/** Ouvre le navigateur. Rend de quoi ouvrir des pages, et de quoi tout refermer. */
async function open(port = 9333, flags = []) {
  const exe = CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (exe === undefined) {
    throw new Error("Aucun navigateur trouvé. Indiquez-en un : O27_BROWSER=/chemin/vers/chrome");
  }
  if ((await versionAt(port)) !== null)
    throw new Error(`Un autre navigateur répond déjà sur le port ${String(port)}.`);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "o27-video-"));
  const child = spawn(
    exe,
    [
      "--headless=new",
      `--remote-debugging-port=${String(port)}`,
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--edge-skip-compat-layer-relaunch",
      "--hide-scrollbars",
      "--force-color-profile=srgb",
      "--autoplay-policy=no-user-gesture-required",
      ...flags,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const clean = async () => {
    child.kill();
    await sleep(800);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    } catch (error) {
      console.warn(`Dossier du navigateur non effacé : ${profile} (${String(error.code)})`);
    }
  };
  let socket;
  try {
    socket = await connect(port);
  } catch (error) {
    await clean();
    throw error;
  }
  let nextId = 1;
  const waiting = new Map();
  const listeners = new Set();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined) {
      const entry = waiting.get(message.id);
      waiting.delete(message.id);
      if (entry === undefined) return;
      if (message.error) entry.reject(new Error(message.error.message));
      else entry.resolve(message.result);
    } else {
      for (const listener of listeners) listener(message);
    }
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  /** Une page de la taille d'un écran donné. `scale` est la finesse de l'image. */
  async function page({ width, height, scale = 1, mobile = true }) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    await call("Page.enable");
    await call("Runtime.enable");
    await call("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: scale,
      mobile,
    });

    const until = (method) =>
      new Promise((resolve) => {
        const listener = (message) => {
          if (message.method === method && message.sessionId === sessionId) {
            listeners.delete(listener);
            resolve(message.params);
          }
        };
        listeners.add(listener);
      });

    async function evaluate(expression) {
      const result = await call("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails) {
        throw new Error(
          result.exceptionDetails.exception?.description ?? result.exceptionDetails.text,
        );
      }
      return result.result.value;
    }

    async function tapAt(x, y) {
      const at = { x, y, button: "left", clickCount: 1 };
      await call("Input.dispatchMouseEvent", { type: "mousePressed", ...at });
      await call("Input.dispatchMouseEvent", { type: "mouseReleased", ...at });
    }

    const on = (method, heard) => {
      listeners.add((message) => {
        if (message.method === method && message.sessionId === sessionId) heard(message.params);
      });
    };

    return {
      call,
      on,
      evaluate,
      tapAt,
      async press(key) {
        await call("Input.dispatchKeyEvent", { type: "keyDown", ...key });
        await call("Input.dispatchKeyEvent", { type: "keyUp", ...key });
      },
      /** Du code lancé avant celui de la page, à chaque ouverture (pour préparer la sauvegarde). */
      before: (source) => call("Page.addScriptToEvaluateOnNewDocument", { source }),
      async goto(url) {
        const loaded = until("Page.loadEventFired");
        await call("Page.navigate", { url });
        await loaded;
      },
      /** Touche le milieu d'un élément. Rend faux s'il n'est pas à l'écran. */
      async tap(selector) {
        const point = await evaluate(`(() => {
          const element = document.querySelector(${JSON.stringify(selector)});
          if (!element) return null;
          const box = element.getBoundingClientRect();
          return [box.x + box.width / 2, box.y + box.height / 2];
        })()`);
        if (point === null) return false;
        await tapAt(point[0], point[1]);
        return true;
      },
      /** Une image de la page, en JPEG. */
      async shot(quality = 86) {
        const { data } = await call("Page.captureScreenshot", { format: "jpeg", quality });
        return Buffer.from(data, "base64");
      },
      close: () => send("Target.closeTarget", { targetId }),
    };
  }

  return {
    page,
    async close() {
      const gone = new Promise((resolve) => child.once("exit", resolve));
      send("Browser.close").catch(() => undefined);
      await Promise.race([gone, sleep(2000)]);
      socket.close();
      await clean();
    },
  };
}

module.exports = { open, sleep };
