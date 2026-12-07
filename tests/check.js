// Checks what content edits can break: photo files and references, what src/lib/timeline.ts
// shows as of each milestone's month, then the built page at desktop and phone width.
// Run by run.js, which sets SITE (the page's URL) and SITE_MONTH (the "YYYY-MM" it was built
// as of).
const { chromium } = require("playwright-core");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.resolve(__dirname, "..");
const { SITE, SITE_MONTH } = process.env;
let failed = 0;
const check = (ok, msg) => {
  if (!ok) console.log(`FAIL ${msg}`);
  failed += !ok;
};
// Months since year 0, written here rather than taken from the code under test.
const month = (s) => +s.slice(0, 4) * 12 + +(s.slice(5, 7) || 1) - 1;
const ym = (m) =>
  `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
const sm = (src) => src.replace(/\.webp$/, "-sm.webp");

// RIFF chunk ids of a WebP file; EXIF and XMP chunks can carry GPS positions.
const webpChunks = (buf) => {
  const ids = [];
  for (
    let o = 12;
    o + 8 <= buf.length;
    o += 8 + buf.readUInt32LE(o + 4) + (buf.readUInt32LE(o + 4) & 1)
  )
    ids.push(buf.toString("latin1", o, o + 4));
  return ids;
};
const metadata = (buf) =>
  webpChunks(buf).filter((id) => id === "EXIF" || id === "XMP ");
// Odd-sized chunks are padded to even length; an EXIF chunk after one must still be found.
const chunk = (id, n) => {
  const b = Buffer.alloc(8 + n + (n & 1));
  b.write(id);
  b.writeUInt32LE(n, 4);
  return b;
};
check(
  metadata(
    Buffer.concat([
      Buffer.from("RIFF0000WEBP"),
      chunk("ICCP", 3),
      chunk("EXIF", 4),
    ]),
  ).join() === "EXIF",
  "the WebP metadata check misses EXIF after an odd-sized chunk",
);

(async () => {
  const src = (file) => import(pathToFileURL(path.join(ROOT, "src", file)));
  const { items, periods } = await src("data/timeline.ts");
  const { hobbies } = await src("data/hobbies.ts");
  const { asOf } = await src("lib/timeline.ts");

  const ids = new Set();
  const shown = new Set(); // every file under public/ the data shows
  for (const it of [...items, ...hobbies]) {
    check(!ids.has(it.id), `${it.id}: item or hobby id used twice`);
    ids.add(it.id);
    const n = it.images?.length || 0;
    for (const m of it.milestones || [])
      for (const i of m.images || [])
        check(
          Number.isInteger(i) && i >= 0 && i < n,
          `${it.id}: milestone ${m.date} shows photo ${i}, the item has ${n}`,
        );
    for (const im of it.images || []) {
      check(im.alt?.trim(), `${it.id}: ${im.src} has no alt text`);
      check(
        im.src.startsWith("/media/") && im.src.endsWith(".webp"),
        `${it.id}: ${im.src} is not a /media/ .webp from tools/image.sh`,
      );
      for (const s of [im.src, sm(im.src)]) {
        shown.add(s);
        const file = path.join(ROOT, "public", s);
        if (!fs.existsSync(file)) check(false, `${it.id}: ${s} is missing`);
        else {
          const buf = fs.readFileSync(file);
          check(
            buf.toString("latin1", 8, 12) === "WEBP",
            `${it.id}: ${s} is not a WebP file`,
          );
          const meta = metadata(buf);
          check(!meta.length, `${it.id}: ${s} has ${meta} metadata`);
        }
      }
    }
  }
  for (const p of periods)
    if (p.item) check(ids.has(p.item), `period ${p.id}: no item ${p.item}`);
  const media = path.join(ROOT, "public/media");
  for (const f of fs.readdirSync(media, { recursive: true })) {
    const s = `/media/${f.split(path.sep).join("/")}`;
    if (fs.statSync(path.join(media, f)).isFile())
      check(
        shown.has(s),
        `${s} is in public/media but the data shows it nowhere`,
      );
  }

  // As of each milestone's month and the month before: the milestone has its dot exactly from
  // its own month, and only photos that nothing but later milestones show are left out.
  const months = new Set(
    items.flatMap((it) =>
      (it.milestones || []).flatMap((m) => [month(m.date) - 1, month(m.date)]),
    ),
  );
  for (const M of months) {
    const view = asOf(M);
    const at = ym(M);
    for (const raw of items) {
      if (month(raw.date) > M || !raw.milestones) continue;
      const due = raw.milestones.filter((m) => month(m.date) <= M);
      const dots = view.dots
        .filter((d) => d.item.id === raw.id)
        .map((d) => ym(d.month));
      const want = due.map((m) => ym(month(m.date)));
      check(
        dots.join() === want.join(),
        `as of ${at}, ${raw.id} has dots for ${dots.join() || "no months"}, expected ${want}`,
      );
      const it = view.byId[raw.id];
      if (!it) continue;
      const later = raw.milestones.filter((m) => !due.includes(m));
      const kept = (raw.images || []).filter(
        (_, i) =>
          !later.some((m) => m.images?.includes(i)) ||
          due.some((m) => m.images?.includes(i)),
      );
      const srcs = (list) => list.map((im) => im?.src).join();
      check(
        srcs(it.images || []) === srcs(kept),
        `as of ${at}, ${raw.id} keeps photos ${srcs(it.images || [])}, expected ${srcs(kept)}`,
      );
      it.milestones.forEach((m, k) => {
        const got = srcs((m.images || []).map((i) => it.images[i]));
        const want = srcs((due[k].images || []).map((i) => raw.images[i]));
        check(
          got === want,
          `as of ${at}, ${raw.id} milestone ${due[k].date} shows ${got}, expected ${want}`,
        );
      });
    }
  }

  const NOW = month(SITE_MONTH);
  const view = asOf(NOW);
  const expected = items
    .filter((it) => month(it.date) <= NOW)
    .flatMap((it) => it.milestones || [it])
    .filter((x) => month(x.date) <= NOW).length;
  check(
    view.dots.length === expected,
    `src/lib/timeline.ts has ${view.dots.length} dots as of ${SITE_MONTH}, expected ${expected}`,
  );
  // A wrong lane in a row dated after the build fails this build, not only the one that reaches it.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "later-row-"));
  fs.cpSync(path.join(ROOT, "src/lib"), path.join(tmp, "lib"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(tmp, "data"));
  fs.writeFileSync(
    path.join(tmp, "data/timeline.ts"),
    `${fs.readFileSync(path.join(ROOT, "src/data/timeline.ts"), "utf8")}
periods.push({ id: "later", lane: "tertairy", title: "x", start: "2999-01" });`,
  );
  const later = await import(pathToFileURL(path.join(tmp, "lib/timeline.ts")));
  fs.rmSync(tmp, { recursive: true });
  let threw = "";
  try {
    later.asOf(NOW);
  } catch (e) {
    threw = e.message;
  }
  check(
    threw.includes("tertairy"),
    `a 2999 period in lane "tertairy" builds as of ${SITE_MONTH}`,
  );
  // Projects dates and orders an item no earlier than its latest dot.
  for (const it of view.items) {
    const last = Math.max(
      ...view.dots.filter((d) => d.item.id === it.id).map((d) => d.month),
    );
    check(
      view.lastMonth(it) >= last,
      `${it.id}: Projects dates it ${ym(view.lastMonth(it))}, before its dot in ${ym(last)}`,
    );
  }
  // Where the data names the redacted client, and how many times.
  const count = (...html) => html.join("").split('class="redacted"').length - 1;
  const redacted = [
    ...view.periods.map((p, i) => [
      `.tl .head[data-period="${i}"]`,
      count(p.title, p.sub || ""),
    ]),
    ...view.items.map((it) => [`[id="${it.id}"]`, count(it.title, it.text)]),
  ].filter(([, n]) => n);
  // Agent-written work is marked wherever it's listed: its tile, plain row or event has its id.
  const agentRows = view.items.filter((it) => it.agents).map((it) => it.id);
  // Startups are listed from the month they ended, newest first.
  const { ventures } = await src("data/ventures.ts");
  const startups = ventures
    .filter((v) => month(v.end) <= NOW)
    .sort((a, b) => month(b.end) - month(a.end))
    .map((v) => `venture-${v.id}`)
    .join();

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  const widths = [1920, 1280, 390, 320];
  for (const width of widths) {
    const tag = `@${width}`;
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(SITE);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);

    // The photo viewer, open with a keyboard-focused button.
    await p.locator("main .shot").first().click();
    await p.keyboard.press("Shift+Tab"); // the close button opens focused and is last

    const r = await p.evaluate(
      ([redacted, agentRows]) => {
        const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);

        // Timeline labels must stay inside their own lane's column.
        const spills = [];
        for (const cell of document.querySelectorAll(".tl .cell")) {
          const box = cell.getBoundingClientRect();
          for (const el of cell.querySelectorAll(
            ".pin-label, .head-title, .head-sub, .phase, .redacted",
          )) {
            const b = el.getBoundingClientRect();
            if (b.right > box.right + 0.5)
              spills.push(el.textContent.trim().slice(0, 30));
          }
        }

        // WCAG AA text contrast against the nearest opaque background: main and the viewer. The
        // hero's text sits on its photo, which no one colour stands for.
        const ctx = Object.assign(document.createElement("canvas"), {
          width: 1,
          height: 1,
        }).getContext("2d", { willReadFrequently: true });
        const rgba = (c) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = c;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data];
        };
        const lum = (c) =>
          c
            .slice(0, 3)
            .map((v) =>
              (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            )
            .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const bgOf = (el) => {
          for (; el; el = el.parentElement) {
            const c = rgba(getComputedStyle(el).backgroundColor);
            if (c[3] > 200) return c;
          }
          return rgba(getComputedStyle(document.body).backgroundColor);
        };
        const lowContrast = new Set();
        for (const el of document.querySelectorAll("main *, .lightbox *")) {
          if (
            ![...el.childNodes].some(
              (n) => n.nodeType === 3 && n.textContent.trim(),
            ) ||
            !el.getClientRects().length
          )
            continue;
          const cs = getComputedStyle(el);
          const bg = bgOf(el);
          const fg = rgba(cs.color).map((v, i, c) =>
            i < 3 ? (v * c[3] + bg[i] * (255 - c[3])) / 255 : 255,
          );
          const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
          const size = parseFloat(cs.fontSize);
          const large = size >= 24 || (size >= 18.66 && cs.fontWeight >= 700);
          if ((hi + 0.05) / (lo + 0.05) < (large ? 3 : 4.5))
            lowContrast.add(
              `.${[...el.classList].join(".") || el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 24)}"`,
            );
        }

        // The viewer has colours of its own; the page's accent and link colours may not show on it.
        const viewer = document.querySelector(".lightbox");
        const ratio = (color) => {
          const bg = bgOf(viewer);
          const c = rgba(color).map((v, i, c) =>
            i < 3 ? (v * c[3] + bg[i] * (255 - c[3])) / 255 : 255,
          );
          const [hi, lo] = [lum(c), lum(bg)].sort((a, b) => b - a);
          return (hi + 0.05) / (lo + 0.05);
        };
        const focused = document.activeElement;
        const link = getComputedStyle(viewer.querySelector("figcaption a"));

        // Counts laid over photos: legible whether the photo under them is white or black.
        const counts = new Set();
        for (const el of document.querySelectorAll("main .shot[data-more]")) {
          const cs = getComputedStyle(el, "::after");
          for (const under of [
            [255, 255, 255, 255],
            [0, 0, 0, 255],
          ]) {
            const bg = rgba(cs.backgroundColor).map((v, i, c) =>
              i < 3 ? (v * c[3] + under[i] * (255 - c[3])) / 255 : 255,
            );
            const fg = rgba(cs.color).map((v, i, c) =>
              i < 3 ? (v * c[3] + bg[i] * (255 - c[3])) / 255 : 255,
            );
            const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
            if ((hi + 0.05) / (lo + 0.05) < 4.5)
              counts.add(
                `${el.closest(".strip") ? "strip" : "tile"} ${cs.color} on ${cs.backgroundColor}`,
              );
          }
        }
        // DOM order is Tab and screen-reader order; the timeline's cells must follow it down the page.
        const tops = [...document.querySelectorAll(".tl .cell")].map(
          (c) => c.getBoundingClientRect().top,
        );
        const backJumps = tops.filter(
          (t, i) => i && t < tops[i - 1] - 0.5,
        ).length;

        // The redacted client's name, on the page and in the cards: a placeholder whose title says why.
        const marks = [
          document,
          ...[...document.querySelectorAll("template")].map((t) => t.content),
        ].flatMap((root) => [...root.querySelectorAll(".redacted")]);

        // Every section's content keeps to one column.
        const rights = [
          ...document.querySelectorAll(
            ".now-lanes, .work, .timeline, .tiles, .ventures, .events, .hobbies",
          ),
        ].map((e) => Math.round(e.getBoundingClientRect().right));

        // Projects' plain rows share their columns.
        const columns = new Set(
          [...document.querySelectorAll(".plain li")].map((li) =>
            [...li.children]
              .map((c) => Math.round(c.getBoundingClientRect().left))
              .join("/"),
          ),
        );

        return {
          startups: [...document.querySelectorAll(".venture")]
            .map((e) => e.id)
            .join(),
          columns: [...columns],
          unmarked: agentRows.filter(
            (id) => !document.getElementById(id)?.querySelector(".agents"),
          ),
          rights,
          counts: [...counts],
          backJumps,
          ring: focused.matches(".lightbox :focus-visible")
            ? ratio(getComputedStyle(focused).outlineColor)
            : 0,
          link: ratio(link.color),
          underline: ratio(link.textDecorationColor),
          overflow: document.documentElement.scrollWidth - innerWidth,
          dupes: ids.filter((id, i) => ids.indexOf(id) !== i),
          broken: [...document.querySelectorAll('a[href^="#"]')]
            .map((a) => a.getAttribute("href"))
            .filter((h) => !document.getElementById(h.slice(1))),
          spills,
          dots: document.querySelectorAll(".tl .pin").length,
          lowContrast: [...lowContrast],
          unredacted: redacted
            .filter(
              ([sel, n]) =>
                document.querySelector(sel)?.querySelectorAll(".redacted")
                  .length !== n,
            )
            .map(([sel, n]) => `${sel} (${n})`),
          redactedWrong: marks
            .filter((e) => !e.title.trim() || e.textContent !== "Redacted")
            .map((e) => e.outerHTML),
        };
      },
      [redacted, agentRows],
    );
    check(r.overflow <= 0, `${tag}: page scrolls sideways by ${r.overflow}px`);
    check(
      r.startups === startups,
      `${tag}: Startups lists ${r.startups || "nothing"}, expected ${startups}`,
    );
    check(!r.unmarked.length, `${tag}: agent-written ${r.unmarked} not marked`);
    check(
      r.columns.length <= 1,
      `${tag}: Projects rows start their columns at ${r.columns.join(" or ")}`,
    );
    check(
      new Set(r.rights).size === 1,
      `${tag}: sections end at different right edges: ${r.rights}`,
    );
    check(!r.dupes.length, `${tag}: duplicate ids ${r.dupes}`);
    check(!r.broken.length, `${tag}: links to missing ids ${r.broken}`);
    check(
      !r.spills.length,
      `${tag}: timeline labels run into the next lane: ${r.spills.join(", ")}`,
    );
    check(
      r.dots === expected,
      `${tag}: ${r.dots} timeline dots, expected ${expected}`,
    );
    check(
      !r.lowContrast.length,
      `${tag}: low-contrast text ${r.lowContrast.join(", ")}`,
    );
    check(
      r.ring >= 3,
      `${tag}: photo viewer focus ring at ${r.ring.toFixed(2)}:1`,
    );
    check(r.link >= 4.5, `${tag}: photo viewer link at ${r.link.toFixed(2)}:1`);
    check(
      !r.counts.length,
      `${tag}: photo counts unreadable: ${r.counts.join(", ")}`,
    );
    check(
      !r.backJumps,
      `${tag}: Tab goes back up the timeline ${r.backJumps} times`,
    );
    check(
      r.underline >= 3,
      `${tag}: photo viewer link underline at ${r.underline.toFixed(2)}:1`,
    );
    check(
      !r.unredacted.length,
      `${tag}: redacted names missing where the data has them: ${r.unredacted.join(", ")}`,
    );
    check(
      !r.redactedWrong.length,
      `${tag}: redacted names without a title or not reading Redacted: ${r.redactedWrong.join(", ")}`,
    );
    check(!errors.length, `${tag}: console errors: ${errors.join(" | ")}`);
    await p.close();
  }

  // Bars and dots are painted backgrounds: high-contrast mode and print, where paper is light,
  // must still draw them.
  for (const [name, media] of [
    ["forced colours", { forcedColors: "active" }],
    ["print", { media: "print" }],
  ]) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await p.emulateMedia(media);
    await p.goto(SITE);
    await p.keyboard.press("Tab");
    const r = await p.evaluate(() => {
      const [pin, other] = document.querySelectorAll(
        ".tl .pin:not(:has(.is-agents))",
      );
      pin.focus(); // opens its card
      const look = (e) => {
        const c = getComputedStyle(e.querySelector(".pin-label, .head-title"));
        return [
          c.color,
          c.textDecorationLine,
          getComputedStyle(e).outlineStyle,
        ];
      };
      const card = document.querySelector(".peek");
      const tl = document.querySelector(".tl");
      scrollTo({
        top: scrollY + tl.getBoundingClientRect().top + tl.offsetHeight / 2,
        behavior: "instant",
      });
      const css = [
        getComputedStyle(document.querySelector(".tl .mark:not(.is-agents)")),
        getComputedStyle(document.querySelector(".tl .bar"), "::before"),
      ];
      return {
        page: getComputedStyle(document.body).backgroundColor,
        fills: css.map((c) => c.backgroundColor),
        exact: css.map((c) => c.printColorAdjust),
        card: !card.hidden && getComputedStyle(card).display,
        open: look(pin).join(),
        shut: look(other).join(),
        head: (() => {
          const head = document.querySelector(".tl .head:not(.is-current)");
          head.querySelector(".head-title").style.transition = "none"; // read the colour it ends at
          const shut = look(head).join();
          head.setAttribute("aria-expanded", "true");
          return [look(head).join(), shut];
        })(),
        lanes: Math.round(
          tl.getBoundingClientRect().top -
            document.querySelector(".tl-lanes").getBoundingClientRect().bottom,
        ),
      };
    });
    check(
      !r.fills.includes(r.page),
      `${name}: timeline bars or dots drawn in the page's own ${r.page}`,
    );
    if (name === "print") {
      check(
        r.page === "rgb(255, 255, 255)",
        `print: page background ${r.page}, not paper`,
      );
      check(
        r.exact.every((x) => x === "exact"),
        `print: bars and dots drop out without background graphics (${r.exact})`,
      );
      check(
        r.card === "none",
        `print: an open card's display is ${r.card}, not none`,
      );
      check(
        r.open === r.shut && r.head[0] === r.head[1],
        `print: the open card's stop prints as ${r.open}, others as ${r.shut}; a period head as ${r.head[0]}, not ${r.head[1]}`,
      );
      check(
        r.lanes >= 0,
        `print: scrolled to the middle of the timeline, the lane names sit ${-r.lanes}px into it`,
      );
    }
    await p.close();
  }

  await browser.close();
  console.log(
    failed ? `${failed} problems` : `ok: ${widths.length} pages checked`,
  );
  process.exit(failed ? 1 : 0);
})();
