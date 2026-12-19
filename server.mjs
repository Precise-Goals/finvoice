import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { computeCashFlowForecast } from "./src/services/forecastEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "dist");
const HOST = "0.0.0.0";
const PORT = Number(process.env.PORT) || 8080;
const MAX_BODY_BYTES = 256 * 1024;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".splinecode": "application/octet-stream",
};

const sendJson = (res, status, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
};

const readJsonBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8").trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error("Invalid JSON body"), { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });

const serveFile = (res, filePath, cacheControl) => {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const stat = fs.statSync(filePath);
  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": stat.size,
    "Cache-Control": cacheControl,
  });
  fs.createReadStream(filePath).pipe(res);
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname);

  if (req.method === "GET" && pathname === "/healthz") {
    return sendJson(res, 200, { status: "ok", service: "finvoice", runtime: "cloud-run" });
  }

  if (req.method === "POST" && pathname === "/api/forecast") {
    try {
      const body = await readJsonBody(req);
      const forecast = computeCashFlowForecast({
        totalBalance: Number(body.totalBalance) || 0,
        transactions: Array.isArray(body.transactions) ? body.transactions : [],
        goals: Array.isArray(body.goals) ? body.goals : [],
        horizonDays: Math.min(365, Math.max(7, Number(body.horizonDays) || 30)),
        dailyAdjustment: Number(body.dailyAdjustment) || 0,
      });
      return sendJson(res, 200, forecast);
    } catch (err) {
      return sendJson(res, err?.statusCode || 500, { error: err?.message || "Forecast failed" });
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  // Prevent directory traversal outside dist/
  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const resolved = path.resolve(DIST_DIR, relPath);
  if (resolved.startsWith(DIST_DIR + path.sep) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
    const cache = relPath.startsWith("assets/")
      ? "public, max-age=31536000, immutable"
      : "no-cache";
    return serveFile(res, resolved, cache);
  }

  // SPA fallback for client-side React Router routes
  const indexHtml = path.join(DIST_DIR, "index.html");
  if (fs.existsSync(indexHtml)) {
    return serveFile(res, indexHtml, "no-cache");
  }

  return sendJson(res, 404, { error: "Build output missing. Run bun run build first." });
});

server.listen(PORT, HOST, () => {
  console.log(`FinVoice Cloud Run server listening on http://${HOST}:${PORT}`);
});
