// A static server for dist/, as GitHub Pages serves it: / is index.html, unknown paths 404.
const http = require("http");
const fs = require("fs");
const path = require("path");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

module.exports = (root) =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let file = path.join(
        root,
        decodeURIComponent(new URL(req.url, "http://x").pathname),
      );
      if (file.endsWith("/")) file += "index.html";
      fs.readFile(file, (err, body) => {
        if (err) {
          res.writeHead(404, { "content-type": TYPES[".html"] });
          return res.end(fs.readFileSync(path.join(root, "404.html")));
        }
        res.writeHead(200, {
          "content-type":
            TYPES[path.extname(file)] || "application/octet-stream",
        });
        res.end(body);
      });
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
