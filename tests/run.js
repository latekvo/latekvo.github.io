// Builds the site, and again as of the past months interact.js checks, serves each build as
// GitHub Pages would, then runs check.js and interact.js against them. Setup: npm install (in
// this folder). Run: npm test. SKIP_BUILD=1 reuses dist/, built this month or as of SITE_NOW.
// Uses the system Chromium; point CHROMIUM at another binary if needed.
const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const serve = require("./serve.js");

const ROOT = path.resolve(__dirname, "..");
const MONTHS = ["2022-05", "2024-08", "2025-03", "2026-06"];

const today = new Date();
const month =
  process.env.SITE_NOW ||
  `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

const build = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, {
    cwd: ROOT,
    env: { ...process.env, ...env },
    encoding: "utf8",
  });
  if (r.status === 0) return true;
  console.log(`${r.stdout}${r.stderr}FAIL ${cmd} ${args.join(" ")}`);
  return false;
};
const node = (file, env) =>
  new Promise((resolve) =>
    spawn(process.execPath, [path.join(__dirname, file)], {
      env: { ...process.env, ...env },
      stdio: "inherit",
    }).on("exit", (code) => resolve(code === 0)),
  );

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "site-as-of-"));
  const servers = [];
  const url = async (dir) => {
    const s = await serve(dir);
    servers.push(s);
    return `http://127.0.0.1:${s.address().port}/`;
  };
  let ok =
    (process.env.SKIP_BUILD === "1" || build("npm", ["run", "build"])) &&
    MONTHS.every((m) =>
      build("npx", ["astro", "build", "--outDir", path.join(tmp, m)], {
        SITE_NOW: m,
      }),
    );
  // A malformed SITE_NOW stops the build instead of publishing an empty timeline.
  const bad = spawnSync(
    "npx",
    ["astro", "build", "--outDir", path.join(tmp, "bad")],
    {
      cwd: ROOT,
      env: { ...process.env, SITE_NOW: "2023/06" },
      encoding: "utf8",
    },
  );
  if (bad.status === 0 || !`${bad.stdout}${bad.stderr}`.includes("SITE_NOW")) {
    console.log("FAIL SITE_NOW=2023/06 builds");
    ok = false;
  }
  if (ok) {
    const asOf = {};
    for (const m of MONTHS) asOf[m] = await url(path.join(tmp, m));
    const env = {
      SITE: await url(path.join(ROOT, "dist")),
      SITE_MONTH: month,
      SITE_AS_OF: JSON.stringify(asOf),
    };
    const checked = await node("check.js", env);
    ok = (await node("interact.js", env)) && checked;
  }
  for (const s of servers) s.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(ok ? 0 : 1);
})();
