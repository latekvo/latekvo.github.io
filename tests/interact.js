// Interaction checks: the timeline's hover card, taps, keyboard, the photo viewer, and the page as
// of past months. Run by run.js, which sets SITE and SITE_MONTH (see check.js) and SITE_AS_OF: a
// JSON map from "YYYY-MM" to the URL of the site built as of that month.
const { chromium } = require("playwright-core");
const path = require("path");
const { pathToFileURL } = require("url");

const { SITE, SITE_MONTH } = process.env;
const AS_OF = JSON.parse(process.env.SITE_AS_OF);
const CHROMIUM = process.env.CHROMIUM || "/usr/bin/chromium";
let failed = 0;
const check = (ok, msg) => {
  if (!ok) console.log(`FAIL ${msg}`);
  failed += !ok;
};
const month = (s) => +s.slice(0, 4) * 12 + +(s.slice(5, 7) || 1) - 1;
const peek = (p) =>
  p.evaluate(() => {
    const k = document.querySelector(".peek");
    return {
      hidden: k.hidden,
      title: k.querySelector(".peek-title")?.textContent,
      shots: k.querySelectorAll(".shot").length,
    };
  });
const titles = (p, sel) =>
  p.evaluate(
    (sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent),
    sel,
  );

(async () => {
  const { items, lanes, periods } = await import(
    pathToFileURL(path.resolve(__dirname, "../src/data/timeline.ts"))
  );
  const { hobbies } = await import(
    pathToFileURL(path.resolve(__dirname, "../src/data/hobbies.ts"))
  );
  const { ventures } = await import(
    pathToFileURL(path.resolve(__dirname, "../src/data/ventures.ts"))
  );
  const byId = Object.fromEntries(items.map((it) => [it.id, it]));
  const NOW = month(SITE_MONTH);
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  const errors = [];
  const open = async (opts = {}, url = SITE) => {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 900 },
      reducedMotion: "reduce", // no smooth scrolling under the measurements
      ...opts,
    });
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    return p;
  };
  // A data field's HTML as the page's text shows it.
  const text = (p, html) =>
    p.evaluate(
      (h) =>
        Object.assign(document.createElement("div"), { innerHTML: h })
          .textContent,
      html,
    );

  // Mouse: hover shows the card, it survives the trip into it, and leaving hides it.
  let p = await open();
  const jet = byId["jet-engine"];
  const dot = p.locator('.pin[data-dot="jet-engine.1"]');
  await dot.scrollIntoViewIfNeeded();
  await dot.hover();
  let k = await peek(p);
  check(
    !k.hidden &&
      k.title === jet.title &&
      k.shots === Math.min(jet.milestones[1].images.length, 4),
    `hover card: ${JSON.stringify(k)}`,
  );
  check(
    await dot.getAttribute("aria-expanded"),
    "hovered dot is not marked expanded",
  );
  await p.locator(".peek .shot").first().hover();
  await p.waitForTimeout(300);
  check(!(await peek(p)).hidden, "card closes on the way into it");
  // Its photos open the viewer on the milestone's photo, and arrows step through the item.
  await p.locator(".peek .shot").first().click();
  const cap = () =>
    p.evaluate(
      () => document.querySelector(".lightbox[open] figcaption")?.textContent,
    );
  const fire = jet.images[jet.milestones[1].images[0]].caption;
  check((await cap())?.startsWith(fire), `viewer caption: ${await cap()}`);
  await p.keyboard.press("ArrowRight");
  check(
    (await cap())?.includes(`2 / ${jet.images.length}`),
    `arrow step: ${await cap()}`,
  );
  await p.keyboard.press("Escape");
  check(
    !(await p.evaluate(() => document.querySelector(".lightbox").open)),
    "Escape leaves the viewer open",
  );
  await p.mouse.move(2, 2);
  await p.waitForTimeout(400);
  check((await peek(p)).hidden, "card stays after the pointer leaves");
  // Escape while the mouse is on its way to another dot: no card comes back after it.
  await dot.hover();
  const other = await p.evaluate(() => {
    const a = document
      .querySelector('.tl [data-dot="jet-engine.1"]')
      .getBoundingClientRect();
    const [r] = [...document.querySelectorAll(".tl .pin[data-dot] .pin-label")]
      .map((l) => l.getBoundingClientRect())
      .filter(
        (r) =>
          r.top > 0 && r.bottom < innerHeight && Math.abs(r.top - a.top) > 2,
      )
      .sort((x, y) => Math.abs(x.top - a.top) - Math.abs(y.top - a.top));
    return [r.left + 4, r.top + r.height / 2];
  });
  await p.mouse.move(...other);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(250);
  check((await peek(p)).hidden, "a card opens after Escape");
  // Same, but keyboard focus opens a third card instead: it keeps its card.
  await dot.hover();
  await p.mouse.move(...other);
  const third = await p.evaluate(([x, y]) => {
    const skip = [
      document.querySelector('.tl [data-dot="jet-engine.1"]'),
      document.elementFromPoint(x, y)?.closest(".pin"),
    ];
    const d = [...document.querySelectorAll(".tl .pin[data-dot]")].find(
      (d) => !skip.includes(d),
    );
    d.focus({ preventScroll: true });
    return d.dataset.dot;
  }, other);
  await p.waitForTimeout(250);
  check(
    (await p.evaluate(
      () => document.querySelector("[aria-expanded]")?.dataset.dot,
    )) === third,
    "a dot the mouse was passing takes the card from the focused one",
  );
  await p.mouse.move(2, 2);
  // A plain click on a dot follows it to the item's tile.
  await dot.click();
  check(
    (await p.evaluate(() => location.hash)) === "#jet-engine",
    "dot click does not go to the tile",
  );

  // A period with no item is a button that toggles its card.
  const dover = p.locator(".head", { hasText: "Dover Fueling Solutions" });
  await dover.scrollIntoViewIfNeeded();
  await dover.hover();
  k = await peek(p);
  check(
    !k.hidden && k.title === "Dover Fueling Solutions",
    `period card: ${JSON.stringify(k)}`,
  );

  // Keyboard: focus opens the card, Tab walks into it, Escape closes it and returns to the dot.
  await p.mouse.move(2, 2);
  await p.waitForTimeout(300);
  // Shift+Tab from the next stop lands on the dot by keyboard, as a reader would.
  const before = (key) =>
    p.evaluate((key) => {
      const stops = [...document.querySelectorAll("main a[href], main button")];
      stops[
        stops.indexOf(document.querySelector(`.tl [data-dot="${key}"]`)) + 1
      ].focus();
    }, key);
  await before("hairpin.0");
  await p.keyboard.press("Shift+Tab");
  check(
    (await peek(p)).title === (await text(p, byId.hairpin.title)),
    "focus does not open the card",
  );
  await p.keyboard.press("Tab");
  check(
    await p.evaluate(() => document.activeElement.closest(".peek") !== null),
    "Tab from a dot does not reach its card",
  );
  await p.keyboard.press("Escape");
  check((await peek(p)).hidden, "Escape leaves the card open");
  check(
    await p.evaluate(() => document.activeElement.dataset.dot === "hairpin.0"),
    "Escape does not refocus the dot",
  );
  // Escape on a card the mouse opened closes it and leaves focus and scrolling alone.
  await p.locator('.pin[data-dot="jet-engine.1"]').hover();
  await p.mouse.wheel(0, -200);
  await p.waitForTimeout(150);
  const y = await p.evaluate(() => scrollY);
  await p.keyboard.press("Escape");
  const after = await p.evaluate(() => [
    scrollY,
    document.activeElement.dataset.dot,
  ]);
  check(
    (await peek(p)).hidden && after[0] === y && after[1] !== "jet-engine.1",
    `Escape on a hovered card: scrolled ${after[0] - y}px, focus on ${after[1]}`,
  );
  await p.mouse.move(2, 2);

  const top = await p.evaluate(() =>
    [...document.querySelectorAll(".year")]
      .sort(
        (a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top,
      )[0]
      .textContent.trim(),
  );
  check(+top === Math.floor(NOW / 12), `newest-first starts at ${top}`);
  // The join between the two school periods, and the current periods at the top and in Now.
  check(
    (await p.locator(".join").count()) === 1,
    "school's move from Primary to Secondary is not drawn",
  );
  const ongoing = [];
  for (const lane of lanes) {
    const cur = periods.find(
      (x) =>
        x.lane === lane.id &&
        month(x.start) <= NOW &&
        (x.end === "now" || month(x.end) >= NOW),
    );
    if (cur) ongoing.push(await text(p, cur.title));
  }
  for (const sel of [".head.is-current .head-title", ".now-title"]) {
    const got = await titles(p, sel);
    check(
      got.join("|") === ongoing.join("|"),
      `current periods (${sel}): ${got}, expected ${ongoing}`,
    );
  }

  // Tiles open the viewer too.
  const tile = p.locator("#projects .tile .shot").first();
  await tile.click();
  const tileTitle = await text(
    p,
    byId[await tile.getAttribute("data-item")].title,
  );
  check((await cap())?.includes(tileTitle), `tile viewer: ${await cap()}`);
  // The page behind holds still while the viewer is open.
  const held = await p.evaluate(() => scrollY);
  await p.mouse.move(640, 450);
  await p.mouse.wheel(0, 1200);
  await p.waitForTimeout(150);
  await p.keyboard.press("Escape");
  check(
    (await p.evaluate(() => scrollY)) === held,
    `scrolling in the viewer moved the page by ${(await p.evaluate(() => scrollY)) - held}px`,
  );
  // Hobby photos open in the viewer too, and step through their own hobby's.
  for (const h of hobbies) {
    await p.locator(`#hobbies .shot[data-item="${h.id}"]`).first().click();
    await p.waitForTimeout(150);
    await p.keyboard.press("ArrowRight");
    const shown = await p.evaluate(() => [
      document.querySelector(".lightbox").open,
      document.querySelector(".lightbox img").getAttribute("src"),
      document.querySelector(".lightbox figcaption a")?.getAttribute("href"),
    ]);
    const want = [true, h.images[1].src, `#${h.id}`];
    check(
      shown.join() === want.join(),
      `hobby viewer: ${shown}, expected ${want}`,
    );
    await p.keyboard.press("Escape");
  }
  await p.close();

  // Touch: the first tap opens the card as a sheet, the second follows the link.
  const phone = {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  };
  p = await open(phone);
  const tdot = p.locator('.pin[data-dot="ornithopter.0"]');
  await tdot.scrollIntoViewIfNeeded();
  await tdot.tap();
  await p.waitForTimeout(200);
  const sheet = await p.evaluate(() => {
    const k = document.querySelector(".peek");
    const r = k.getBoundingClientRect();
    const dot = document
      .querySelector('.pin[data-dot="ornithopter.0"]')
      .getBoundingClientRect();
    return {
      hidden: k.hidden,
      hash: location.hash,
      inView: r.top >= 0 && r.bottom <= innerHeight && r.width > 300,
      dotClear: dot.top >= 0 && dot.bottom <= r.top,
    };
  });
  check(
    !sheet.hidden && !sheet.hash && sheet.inView && sheet.dotClear,
    `first tap: ${JSON.stringify(sheet)}`,
  );
  await tdot.tap();
  check(
    (await p.evaluate(() => location.hash)) === "#ornithopter",
    "second tap does not follow the link",
  );
  await p.close();

  // A glide from a dot to its card's first photo, across the gap and any dots on the way: the card stays the same and open.
  p = await open();
  await p.keyboard.press("Tab"); // later focus() calls count as keyboard focus, which opens cards
  const crossing = await p.evaluate(() => {
    const found = [];
    for (const d of document.querySelectorAll(".tl .pin[data-dot]")) {
      scrollBy(0, d.getBoundingClientRect().top - innerHeight / 2);
      d.focus({ preventScroll: true });
      const r = d.getBoundingClientRect();
      const s = document.querySelector(".peek .shot")?.getBoundingClientRect();
      if (!s) continue;
      const [x0, y0, x1, y1] = [
        r.left + 4,
        r.top + r.height / 2,
        s.left + s.width / 2,
        s.top + s.height / 2,
      ];
      for (let i = 1; i < 25; i++) {
        const o = document
          .elementFromPoint(
            x0 + ((x1 - x0) * i) / 25,
            y0 + ((y1 - y0) * i) / 25,
          )
          ?.closest(".tl .pin[data-dot], .tl .head");
        if (o && o !== d) {
          found.push(d.dataset.dot);
          break;
        }
      }
      if (found.length === 3) break;
    }
    return found;
  });
  await p.keyboard.press("Escape");
  check(
    crossing.length === 3,
    `only ${crossing.length} dots have another dot between them and their card`,
  );
  for (const key of [
    "radon.0",
    "appcontrolbench.0",
    "jet-engine.1",
    ...crossing,
  ]) {
    const d = p.locator(`.tl [data-dot="${key}"]`);
    await p.mouse.move(2, 2);
    await p.waitForTimeout(400);
    await d.scrollIntoViewIfNeeded();
    await p.evaluate(
      (k) =>
        scrollBy(
          0,
          document
            .querySelector(`.tl [data-dot="${k}"]`)
            .getBoundingClientRect().top -
            innerHeight / 2,
        ),
      key,
    );
    await d.hover();
    const g = await p.evaluate((k) => {
      const r = document
        .querySelector(`.tl [data-dot="${k}"]`)
        .getBoundingClientRect();
      const s = document.querySelector(".peek .shot").getBoundingClientRect();
      return {
        from: [r.left + 4, r.top + r.height / 2],
        to: [s.left + s.width / 2, s.top + s.height / 2],
        title: document.querySelector(".peek-title").textContent,
      };
    }, key);
    await p.mouse.move(...g.from);
    await p.mouse.move(...g.to, { steps: 25 });
    await p.waitForTimeout(350);
    k = await peek(p);
    check(
      !k.hidden && k.title === g.title,
      `glide into ${key}'s card: ${JSON.stringify(k)}`,
    );
  }
  // Every card stays on screen and never covers the dot or period it describes, mid-screen or at the bottom edge.
  // Touch screens wider than a phone (Android Chrome's viewport handling: isMobile) place cards the same way.
  const placement = (pg) =>
    pg.evaluate(() => {
      const out = [];
      for (const at of [0.5, 1])
        for (const e of document.querySelectorAll(
          ".tl .pin[data-dot], .tl .head",
        )) {
          scrollBy(
            0,
            e.getBoundingClientRect().bottom -
              innerHeight * at +
              (at === 1 ? 30 : 0),
          );
          e.focus({ preventScroll: true });
          const c = document.querySelector(".peek").getBoundingClientRect();
          const r = e.getBoundingClientRect();
          const spills = document
            .elementFromPoint(c.left + c.width / 2, c.bottom + 3)
            ?.closest(".peek"); // content below a capped card
          const inView =
            c.top >= 0 &&
            c.bottom <= innerHeight &&
            c.left >= 0 &&
            c.right <= innerWidth &&
            !spills;
          const clear =
            c.right <= r.left ||
            c.left >= r.right ||
            c.bottom <= r.top ||
            c.top >= r.bottom;
          const tl = e.closest(".tl").getBoundingClientRect();
          const beside =
            r.right + c.width + 12 <= tl.right
              ? c.left >= r.right
              : r.left - c.width - 8 >= tl.left
                ? c.right <= r.left
                : true;
          if (!inView || !clear || !beside)
            out.push(
              `${e.dataset.dot || e.dataset.period}@${at}${inView ? "" : " offscreen"}${clear ? "" : " covering"}${beside ? "" : " not beside"}`,
            );
        }
      return out;
    });
  const mobile = await browser.newPage({
    viewport: { width: 820, height: 1180 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  for (const [pg, width, height] of [
    [p, 1280, 900],
    [p, 768, 900],
    [p, 900, 900],
    [p, 844, 390],
    [mobile, 820, 1180],
    [mobile, 844, 390],
    [mobile, 900, 900],
    [mobile, 390, 844],
  ]) {
    await pg.setViewportSize({ width, height });
    await pg.goto(SITE);
    await pg.keyboard.press("Tab");
    const bad = await placement(pg);
    check(
      !bad.length,
      `${width}x${height}${pg === mobile ? " mobile" : ""} card placement: ${bad.slice(0, 5).join(", ")}`,
    );
  }
  await mobile.close();
  // A card with room is shown whole, even right after cards that had to scroll.
  await p.setViewportSize({ width: 1280, height: 900 });
  const scrolls = await p.evaluate(() => {
    const d = document.querySelector('.tl [data-dot="ornithopter.0"]');
    d.scrollIntoView({ block: "center" });
    d.focus({ preventScroll: true });
    const k = document.querySelector(".peek");
    return k.scrollHeight - k.clientHeight;
  });
  check(scrolls <= 1, `a card with room scrolls by ${scrolls}px`);
  // Only a label opens its card, not the empty lane beside it.
  await p.goto(SITE);
  const beside = await p.evaluate(() => {
    const d = document.querySelector('.tl [data-dot="ornithopter.0"]');
    d.scrollIntoView({ block: "center" });
    const l = d.querySelector(".pin-label").getBoundingClientRect();
    const cell = d.closest(".cell").getBoundingClientRect();
    return [
      Math.min(l.right + 60, cell.right - 4),
      l.top + l.height / 2,
      cell.right - l.right,
    ];
  });
  await p.mouse.move(beside[0], beside[1]);
  await p.waitForTimeout(150);
  check(
    beside[2] > 30 && (await peek(p)).hidden,
    `hovering the empty lane beside a label opens its card (${Math.round(beside[2])}px of space)`,
  );
  await p.mouse.move(2, 2);
  // Tab from a dot into its card leaves the page where it is, even when the card fills a short screen.
  await p.setViewportSize({ width: 844, height: 390 });
  await p.goto(SITE);
  await before("hairpin.0");
  await p.keyboard.press("Shift+Tab");
  const y0 = await p.evaluate(() => scrollY);
  await p.keyboard.press("Tab");
  const y1 = await p.evaluate(() => [
    scrollY,
    !!document.activeElement.closest(".peek"),
  ]);
  check(
    y1[1] && y1[0] === y0,
    `Tab into a card scrolled the page by ${y1[0] - y0}px`,
  );
  await p.setViewportSize({ width: 1280, height: 900 });
  // Walking the timeline backwards: focus never ends up under the sticky lane names.
  await p.goto(SITE);
  await p.locator("#projects a[href], #projects button").first().focus();
  const hidden = [];
  for (let i = 0; i < 300; i++) {
    await p.keyboard.press("Shift+Tab");
    const r = await p.evaluate(() => {
      const a = document.activeElement;
      if (!a.closest(".tl")) return a.closest("#path") ? "" : null; // null: past the timeline
      const b = a.getBoundingClientRect();
      const lanes = document.querySelector(".tl-lanes").getBoundingClientRect();
      return b.top < lanes.bottom
        ? a.dataset.dot || a.dataset.period || a.className
        : "";
    });
    if (r === null) break;
    if (r) hidden.push(r);
  }
  check(
    !hidden.length,
    `Shift+Tab leaves ${hidden.length} stops under the lane names, e.g. ${hidden.slice(0, 3)}`,
  );
  await p.close();

  // With motion allowed, Tab scrolls smoothly; each card ends up on screen beside its stop.
  p = await open({
    reducedMotion: "no-preference",
    viewport: { width: 1440, height: 900 }, // at 1280 these stops' cards land on screen even placed once
  });
  await p.locator("#work-heading").evaluate((e) => {
    e.scrollIntoView({ behavior: "instant" });
    document
      .querySelector(".work li:last-child a")
      .focus({ preventScroll: true });
  });
  // Scrolling has ended once three readings 100ms apart agree.
  const settled = async () => {
    for (let same = 0, last = -1, y; same < 2; last = y) {
      await p.waitForTimeout(100);
      y = await p.evaluate(() => scrollY);
      same = y === last ? same + 1 : 0;
    }
  };
  const offscreen = [];
  for (let i = 0; i < 20; i++) {
    await p.keyboard.press("Tab");
    await settled();
    await p.waitForTimeout(100);
    const r = await p.evaluate(() => {
      const k = document.querySelector(".peek");
      if (k.hidden) return "";
      const b = k.getBoundingClientRect();
      const vh = document.documentElement.clientHeight;
      return b.top < 0 || b.bottom > vh
        ? `${document.activeElement.textContent.trim().slice(0, 24)} (${Math.round(b.top)}-${Math.round(b.bottom)})`
        : "";
    });
    if (r) offscreen.push(r);
  }
  check(
    !offscreen.length,
    `smooth scrolling leaves Tab-opened cards off screen: ${offscreen.join(", ")}`,
  );
  const cardAt = () =>
    p.evaluate(() => {
      const r = document.querySelector(".peek").getBoundingClientRect();
      return {
        card: r.top,
        end: r.bottom,
        stop: document.activeElement.getBoundingClientRect().top,
        vh: document.documentElement.clientHeight,
      };
    });
  // A wheel turned during the scroll to an off-screen stop fires an early scrollend: the card
  // still ends up on screen beside its stop.
  await p.mouse.move(1435, 450);
  const lateStop = await p.evaluate(() => {
    const pins = [...document.querySelectorAll(".tl .pin")];
    const stops = [...document.querySelectorAll("main a[href], main button")];
    const to = pins[pins.length >> 1];
    scrollTo({
      top: scrollY + to.getBoundingClientRect().top - 1300,
      behavior: "instant",
    });
    stops[stops.indexOf(to) - 1].focus({ preventScroll: true });
    const inCard = document.querySelectorAll(".peek a[href], .peek button");
    inCard[inCard.length - 1]?.focus({ preventScroll: true });
    return to.dataset.dot;
  });
  await p.keyboard.press("Tab");
  await p.waitForTimeout(30);
  await p.mouse.wheel(0, 1500);
  await settled();
  const w = await cardAt();
  check(
    (await p.evaluate(() => document.activeElement.dataset.dot)) === lateStop &&
      w.card >= 0 &&
      w.end <= w.vh &&
      w.card <= w.stop &&
      w.end > w.stop,
    `a wheel during the scroll to ${lateStop} leaves its card at ${Math.round(w.card)}-${Math.round(w.end)}, its stop at ${Math.round(w.stop)}`,
  );
  // A scroll that ends before the stop comes into view, here one with focus scrolling prevented,
  // leaves its card where it was placed.
  const early = await p.evaluate(() => {
    const pin = document.querySelectorAll(".tl .pin")[3];
    scrollTo({
      top: scrollY + pin.getBoundingClientRect().top - 1300,
      behavior: "instant",
    });
    return pin.dataset.dot;
  });
  await settled();
  const placed = await p.evaluate((dot) => {
    document
      .querySelector(`.tl [data-dot="${dot}"]`)
      .focus({ preventScroll: true });
    const top = document.querySelector(".peek").getBoundingClientRect().top;
    scrollBy({ top: 300, behavior: "instant" });
    return top;
  }, early);
  await settled();
  const kept = (await cardAt()).card;
  check(
    Math.abs(kept - (placed - 300)) < 1,
    `a scroll ending with ${early} still out of view re-places its card at ${Math.round(kept)}, not ${Math.round(placed - 300)} with the page`,
  );
  // Likewise up to a stop just above the window, whose scroll passes through view before it ends.
  const astray = [];
  const near = await p.evaluate(() => {
    const pins = [...document.querySelectorAll(".tl .pin")];
    return [pins[(pins.length / 3) | 0], pins[((2 * pins.length) / 3) | 0]].map(
      (e) => e.dataset.dot,
    );
  });
  for (const dot of near)
    for (const [above, delay] of [
      [100, 80],
      [100, 120],
      [300, 80],
      [300, 120],
    ]) {
      await p.evaluate(
        ([dot, above]) => {
          const pin = document.querySelector(`.tl [data-dot="${dot}"]`);
          const stops = [
            ...document.querySelectorAll("main a[href], main button"),
          ].filter((e) => !e.closest(".peek"));
          scrollTo({
            top: scrollY + pin.getBoundingClientRect().top + above,
            behavior: "instant",
          });
          stops[stops.indexOf(pin) + 1].focus({ preventScroll: true });
        },
        [dot, above],
      );
      await p.keyboard.press("Escape");
      await settled();
      await p.keyboard.press("Shift+Tab");
      await p.waitForTimeout(delay);
      await p.mouse.wheel(0, 60);
      await settled();
      const c = await cardAt();
      if (!(c.card >= 0 && c.end <= c.vh && c.card <= c.stop && c.end > c.stop))
        astray.push(
          `${dot} ${above}px up, wheel at ${delay}ms: ${Math.round(c.card)}-${Math.round(c.end)} by ${Math.round(c.stop)}`,
        );
    }
  check(
    !astray.length,
    `a wheel during Shift+Tab's scroll to a nearby stop leaves its card off screen or astray: ${astray.join("; ")}`,
  );
  // A stop on a page at rest, a fraction of a pixel short of its scroll margin, takes focus
  // without scrolling: the card moves with the page on the next scroll, not to the top of the
  // screen.
  const fraction = await p.evaluate(() => {
    const pin = [...document.querySelectorAll(".tl .pin")].find((e) => {
      const f = (e.getBoundingClientRect().top + scrollY) % 1;
      return f > 0.6 && f < 0.9;
    });
    if (!pin) return null;
    scrollTo({
      top: Math.round(scrollY + pin.getBoundingClientRect().top - 80),
      behavior: "instant",
    });
    return pin.dataset.dot;
  });
  await settled();
  await p.evaluate(
    (dot) => document.querySelector(`.tl [data-dot="${dot}"]`).focus(),
    fraction,
  );
  await settled();
  const rest = await cardAt();
  await p.mouse.wheel(0, 500);
  await settled();
  const moved = await cardAt();
  check(
    fraction &&
      rest.stop < 80 &&
      moved.stop < rest.stop - 400 &&
      Math.abs(moved.card - moved.stop - (rest.card - rest.stop)) < 1,
    `a focused stop a fraction of a pixel short of its scroll margin (${fraction}): card ${Math.round(rest.card)} -> ${Math.round(moved.card)}, stop ${rest.stop.toFixed(2)} -> ${Math.round(moved.stop)}`,
  );
  // The same stop, focused at the top of the window, scrolls down to that resting place: its card
  // is placed beside it once there.
  await p.keyboard.press("Escape");
  await p.evaluate((dot) => {
    const pin = document.querySelector(`.tl [data-dot="${dot}"]`);
    const stops = [
      ...document.querySelectorAll("main a[href], main button"),
    ].filter((e) => !e.closest(".peek"));
    scrollTo({
      top: Math.round(scrollY + pin.getBoundingClientRect().top - 2),
      behavior: "instant",
    });
    stops[stops.indexOf(pin) + 1].focus({ preventScroll: true });
  }, fraction);
  await p.keyboard.press("Shift+Tab");
  await settled();
  const shortOf = await cardAt();
  check(
    (await p.evaluate(() => document.activeElement.dataset.dot)) === fraction &&
      shortOf.stop < 80 &&
      shortOf.card <= shortOf.stop - 5,
    `Shift+Tab up to ${fraction} leaves its card at ${Math.round(shortOf.card)}, the stop at ${shortOf.stop.toFixed(2)}`,
  );
  await p.close();

  // In a short window as narrow as a phone's, the sheet's own scroll can leave a Tab-opened stop
  // short of its scroll margin; the next scroll is still the reader's to keep.
  p = await open({ viewport: { width: 600, height: 400 } });
  await p.mouse.move(590, 20);
  await p.keyboard.press("Tab");
  const undone = [];
  const sampled = await p.evaluate(() =>
    [...document.querySelectorAll(".tl .pin")]
      .filter((_, i) => i % 8 === 4)
      .map((e) => e.dataset.dot),
  );
  for (const dot of sampled) {
    await p.evaluate((dot) => {
      const pin = document.querySelector(`.tl [data-dot="${dot}"]`);
      const stops = [
        ...document.querySelectorAll("main a[href], main button"),
      ].filter((e) => !e.closest(".peek"));
      stops[stops.indexOf(pin) - 1].focus();
    }, dot);
    await p.keyboard.press("Escape");
    await p.evaluate((dot) => {
      const pin = document.querySelector(`.tl [data-dot="${dot}"]`);
      scrollTo({
        top: Math.round(scrollY + pin.getBoundingClientRect().top - 401),
        behavior: "instant",
      });
    }, dot);
    await settled();
    await p.keyboard.press("Tab");
    await settled();
    const y = await p.evaluate(() => [
      document.activeElement.dataset.dot,
      scrollY,
    ]);
    await p.mouse.wheel(0, -60);
    await settled();
    const kept = await p.evaluate(() => scrollY);
    if (y[0] !== dot || Math.abs(kept - (y[1] - 60)) > 1)
      undone.push(
        `${dot} (${y[0] === dot ? kept - y[1] : `focus on ${y[0]}`})`,
      );
  }
  check(
    sampled.length && !undone.length,
    `at 600x400, scrolling 60px up after a Tab-opened sheet: ${undone.join(", ")}`,
  );
  await p.close();

  // Shift+Tab up to a stop far or just above, with a wheel turned during that scroll: the sheet
  // still ends up clear of the stop.
  p = await open({
    viewport: { width: 600, height: 800 },
    reducedMotion: "no-preference",
  });
  await p.mouse.move(590, 20);
  await p.keyboard.press("Tab");
  const covered = [];
  for (const dot of sampled.filter((_, i) => i % 2 === 0))
    for (const [above, delay] of [
      [1500, 40],
      [100, 100],
    ]) {
      await p.evaluate(
        ([dot, above]) => {
          const pin = document.querySelector(`.tl [data-dot="${dot}"]`);
          const stops = [
            ...document.querySelectorAll("main a[href], main button"),
          ].filter((e) => !e.closest(".peek"));
          scrollTo({
            top: scrollY + pin.getBoundingClientRect().top + above,
            behavior: "instant",
          });
          stops[stops.indexOf(pin) + 1].focus({ preventScroll: true });
        },
        [dot, above],
      );
      await p.keyboard.press("Escape");
      await settled();
      await p.keyboard.press("Shift+Tab");
      await p.waitForTimeout(delay);
      await p.mouse.wheel(0, 60);
      await settled();
      const r = await p.evaluate(() => [
        document.activeElement.dataset.dot,
        document.activeElement.getBoundingClientRect().bottom,
        document.querySelector(".peek").getBoundingClientRect().top,
      ]);
      if (r[0] !== dot || r[1] > r[2])
        covered.push(
          `${dot} ${above}px up (${r[0] === dot ? `${Math.round(r[1])} > ${Math.round(r[2])}` : `focus on ${r[0]}`})`,
        );
    }
  check(
    covered.length === 0,
    `a wheel during Shift+Tab's scroll leaves the sheet over its stop: ${covered.join(", ")}`,
  );
  // A scroll that ends before focus scrolls the stop in leaves the sheet waiting for that one.
  const waited = await p.evaluate(() => {
    const pin = [...document.querySelectorAll(".tl .pin")].find((e) =>
      document
        .querySelector(`template[data-card="${e.dataset.dot}"]`)
        .content.querySelector(".strip"),
    );
    scrollTo({
      top: scrollY + pin.getBoundingClientRect().top + 300,
      behavior: "instant",
    });
    return pin.dataset.dot;
  });
  await settled();
  await p.evaluate((dot) => {
    document
      .querySelector(`.tl [data-dot="${dot}"]`)
      .focus({ preventScroll: true });
    scrollBy({ top: -100, behavior: "instant" });
  }, waited);
  await settled();
  await p.evaluate(
    (dot) =>
      document
        .querySelector(`.tl [data-dot="${dot}"]`)
        .scrollIntoView({ block: "center", behavior: "smooth" }),
    waited,
  );
  await settled();
  const uncovered = await p.evaluate(() => [
    document.activeElement.getBoundingClientRect().bottom,
    document.querySelector(".peek").getBoundingClientRect().top,
  ]);
  check(
    uncovered[0] <= uncovered[1],
    `after an early scroll end, the sheet covers ${waited} (${Math.round(uncovered[0])} > ${Math.round(uncovered[1])})`,
  );
  await p.close();

  // Without scrollend, a pause in scrolling stands in for it; a card closed before that pause ends
  // stays closed.
  p = await browser.newPage({
    viewport: { width: 600, height: 700 },
    reducedMotion: "no-preference",
  });
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(() => {
    delete Window.prototype.onscrollend;
    delete window.onscrollend;
  });
  await p.goto(SITE);
  await p.keyboard.press("Tab");
  const ghost = await p.evaluate(async () => {
    const pins = [...document.querySelectorAll(".tl .pin")];
    const far = pins[pins.length >> 1];
    scrollTo({
      top: scrollY + far.getBoundingClientRect().top - 2000,
      behavior: "instant",
    });
    await new Promise((r) => setTimeout(r, 300));
    far.focus(); // a smooth scroll of 2000px
    await new Promise((r) => setTimeout(r, 150));
    const vh = document.documentElement.clientHeight;
    pins
      .find((e) => {
        const b = e.getBoundingClientRect();
        return b.top >= 80 && b.bottom <= vh;
      })
      ?.focus({ preventScroll: true });
    return "onscrollend" in window;
  });
  await p.keyboard.press("Escape");
  await p.waitForTimeout(800);
  check(
    !ghost && (await peek(p)).hidden,
    `without scrollend, a card closed mid-scroll comes back: ${JSON.stringify(await peek(p))}`,
  );
  // That pause still places the sheet clear of a stop focus scrolled in: here one whose card has
  // photos, centred under its tall sheet by Shift+Tab's scroll.
  const below = await p.evaluate(() => {
    const to = [...document.querySelectorAll(".tl .pin")].find((e) =>
      document
        .querySelector(`template[data-card="${e.dataset.dot}"]`)
        .content.querySelector(".strip"),
    );
    const stops = [
      ...document.querySelectorAll("main a[href], main button"),
    ].filter((e) => !e.closest(".peek"));
    scrollTo({
      top: scrollY + to.getBoundingClientRect().top + 1500,
      behavior: "instant",
    });
    stops[stops.indexOf(to) + 1].focus({ preventScroll: true });
    return to.dataset.dot;
  });
  await p.keyboard.press("Escape");
  await settled();
  await p.keyboard.press("Shift+Tab");
  await settled();
  await p.waitForTimeout(300);
  const clear = await p.evaluate(() => [
    document.activeElement.dataset.dot,
    document.activeElement.getBoundingClientRect().bottom,
    document.querySelector(".peek").getBoundingClientRect().top,
  ]);
  check(
    clear[0] === below && clear[1] <= clear[2],
    `without scrollend, Shift+Tab to ${below} leaves ${clear[0]} at ${Math.round(clear[1])}, under the sheet at ${Math.round(clear[2])}`,
  );
  await p.close();

  // In a mouse window as narrow as a phone's, the card is the sheet: crossing dots on the way to
  // another opens nothing and leaves the page still; a click opens that dot's own card, a second
  // follows its link.
  p = await open({ viewport: { width: 600, height: 800 } });
  const [via, to, still0] = await p.evaluate(() => {
    const pins = [...document.querySelectorAll(".tl .pin")];
    scrollTo({
      top: scrollY + pins[12].getBoundingClientRect().top - 650,
      behavior: "instant",
    });
    const at = (e) => {
      const r = e.getBoundingClientRect();
      return [r.left + 6, r.top + r.height / 2, e.dataset.dot, e.hash];
    };
    return [at(pins[11]), at(pins[12]), scrollY];
  });
  await p.mouse.move(via[0], via[1], { steps: 4 });
  await p.mouse.move(to[0], to[1], { steps: 4 });
  await p.waitForTimeout(400);
  check(
    (await peek(p)).hidden && (await p.evaluate(() => scrollY)) === still0,
    `crossing dots in a 600px mouse window: card ${JSON.stringify(await peek(p))}, page moved ${(await p.evaluate(() => scrollY)) - still0}px`,
  );
  await p.mouse.click(to[0], to[1]);
  const opened = await p.evaluate(
    () => document.querySelector(".tl [aria-expanded]")?.dataset.dot,
  );
  check(
    opened === to[2] && !(await peek(p)).hidden,
    `a click in a 600px mouse window opens ${opened}, not ${to[2]}`,
  );
  await p.mouse.move(300, 5);
  await p.waitForTimeout(400);
  check(
    !(await peek(p)).hidden,
    "in a 600px mouse window, the sheet a click opened closes when the mouse leaves its dot",
  );
  await p.locator(`.tl [data-dot="${to[2]}"]`).click();
  check(
    (await p.evaluate(() => location.hash)) === to[3],
    `a second click in a 600px mouse window leads to ${await p.evaluate(() => location.hash)}, not ${to[3]}`,
  );
  await p.close();

  p = await open();
  // Keyboard focus scrolls the page under a resting mouse; each focused dot or period keeps its own card.
  await p.mouse.move(900, 300);
  await p.evaluate(() => {
    const stops = [...document.querySelectorAll("main a[href], main button")];
    stops[
      stops.indexOf(document.querySelector(".tl .pin, .tl .head")) - 1
    ].focus();
  });
  const lost = [];
  for (let i = 0; i < 40; i++) {
    await p.keyboard.press("Tab");
    await p.waitForTimeout(350);
    const miss = await p.evaluate(() => {
      const a = document.activeElement;
      const ok =
        !document.querySelector(".peek").hidden &&
        a.getAttribute("aria-expanded") === "true";
      return a.matches(".tl .pin[data-dot], .tl .head") && !ok
        ? a.dataset.dot || a.dataset.period
        : null;
    });
    if (miss) lost.push(miss);
  }
  check(
    !lost.length,
    `with the mouse resting over the page, Tab lost the card of ${lost.join(", ")}`,
  );
  await p.mouse.move(2, 2);
  // A period button: hovering opens it and a click leaves it open; Enter toggles it.
  const period = p.locator(".head", { hasText: "Dover Fueling Solutions" });
  await period.scrollIntoViewIfNeeded();
  await period.hover();
  await p.waitForTimeout(200);
  check(
    (await peek(p)).title === "Dover Fueling Solutions",
    "hovering a period does not open its card",
  );
  await period.click();
  k = await peek(p);
  check(
    !k.hidden && k.title === "Dover Fueling Solutions",
    "a click on a hovered period closes its card",
  );
  await period.press("Enter");
  check((await peek(p)).hidden, "Enter does not close a period's card");
  await period.press("Enter");
  check(!(await peek(p)).hidden, "Enter does not open a period's card");
  // Keyboard: a photo opened from the card hands focus back to it.
  await before("jet-engine.1");
  await p.keyboard.press("Shift+Tab");
  for (
    let i = 0;
    i < 3 &&
    !(await p.evaluate(() => document.activeElement.matches(".peek .shot")));
    i++
  )
    await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  check(
    await p.evaluate(() => document.querySelector(".lightbox").open),
    "Enter on a card photo opens no viewer",
  );
  await p.locator('.lightbox-step[data-step="1"]').focus();
  await p.keyboard.press("Enter");
  // The mouse crosses from the photo to the close button, over the card's page underneath.
  for (const sel of [".lightbox img", ".lightbox-close"]) {
    const b = await p.locator(sel).boundingBox();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 });
  }
  await p.waitForTimeout(400);
  await p.keyboard.press("Escape");
  check(
    await p.evaluate(() =>
      document.activeElement.matches(".peek:not([hidden]) .shot"),
    ),
    `focus after closing a card's photo: ${await p.evaluate(() => document.activeElement.outerHTML.slice(0, 60))}`,
  );
  // Tall photos fit the viewer with their caption; the viewer wraps around.
  const tall = items.find((it) =>
    it.images?.some((im) => im.src.endsWith("route.webp")),
  );
  const tallAt = tall.images.findIndex((im) => im.src.endsWith("route.webp"));
  await p
    .locator(`main .shot[data-item="${tall.id}"][data-i="${tallAt}"]`)
    .first()
    .click();
  await p.evaluate(() =>
    Promise.all(
      [...document.querySelectorAll(".lightbox img")].map((i) =>
        i.decode().catch(() => {}),
      ),
    ),
  );
  const fit = await p.evaluate(() => {
    const d = document.querySelector(".lightbox");
    return [d.querySelector("img"), d.querySelector("figcaption")].map(
      (e) => e.getBoundingClientRect().bottom <= innerHeight,
    );
  });
  check(
    (await cap())?.startsWith(tall.images[tallAt].caption) &&
      fit.every(Boolean),
    `tall photo or its caption runs off the viewer: ${fit}, ${await cap()}`,
  );
  await p.evaluate(() => document.querySelector(".lightbox").close());
  await p
    .locator(`main .shot[data-item="${tall.id}"][data-i="0"]`)
    .first()
    .click();
  await p.keyboard.press("ArrowLeft");
  const n = tall.images.length;
  check(
    (await cap())?.includes(`${n} / ${n}`),
    `ArrowLeft from the first photo: ${await cap()}`,
  );
  await p.mouse.click(5, 450); // the dark backdrop
  check(
    !(await p.evaluate(() => document.querySelector(".lightbox").open)),
    "a click on the backdrop leaves the viewer open",
  );
  await p.close();

  // Touch: following the card's own link closes the sheet; a tap outside closes it even without a click (iOS).
  p = await open(phone);
  const odot = p.locator('.pin[data-dot="ornithopter.0"]');
  await odot.scrollIntoViewIfNeeded();
  await odot.tap();
  await p.locator(".peek-title a").tap();
  check(
    (await peek(p)).hidden &&
      (await p.evaluate(() => location.hash)) === "#ornithopter",
    "the sheet stays over the item it linked to",
  );
  await odot.scrollIntoViewIfNeeded();
  await odot.tap();
  const touch = (type) =>
    p.evaluate(
      (type) =>
        document
          .querySelector("#projects-heading")
          .dispatchEvent(
            new PointerEvent(type, { pointerType: "touch", bubbles: true }),
          ),
      type,
    );
  await touch("pointerdown");
  await touch("pointercancel"); // how a touch that scrolls the page ends
  check(!(await peek(p)).hidden, "scrolling the page closes the sheet");
  await touch("pointerdown");
  await touch("pointerup");
  check(
    (await peek(p)).hidden,
    "a tap outside without a click leaves the sheet open",
  );
  await p.keyboard.press("Escape"); // if it stayed open, out of the way of what follows
  // A photo opened from the sheet: taps in the viewer keep the sheet; the caption's link closes it.
  await p.evaluate(() =>
    history.replaceState(null, "", location.pathname + location.search),
  );
  await odot.scrollIntoViewIfNeeded();
  await odot.tap();
  await p.locator(".peek .shot").first().tap();
  await p.locator('.lightbox-step[data-step="1"]').tap();
  await p.locator(".lightbox-close").tap();
  check(
    !(await peek(p)).hidden,
    "a tap in the photo viewer closes the sheet behind it",
  );
  await p.locator(".peek .shot").first().tap();
  await p.locator(".lightbox figcaption a").tap();
  check(
    (await peek(p)).hidden &&
      (await p.evaluate(() => location.hash)) === "#ornithopter",
    "the viewer's caption link leaves the sheet over the item",
  );
  // The viewer's photo count never breaks across lines.
  await p.locator("#swm-docs .shot").first().tap();
  const counter = await p.evaluate(() => {
    const span = document.querySelector(".lightbox figcaption span");
    const w = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode()) && !n.data.includes("/"));
    const r = document.createRange();
    r.setStart(n, n.data.search(/\d+ ?\/?/));
    r.setEnd(n, n.data.length);
    return [
      n.data.trim(),
      new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size,
    ];
  });
  check(
    counter[1] === 1,
    `photo count "${counter[0]}" breaks across ${counter[1]} lines`,
  );
  await p.locator(".lightbox-close").tap();
  // Height-only resizes (a phone's URL bar) keep the sheet; width changes close it.
  await odot.tap();
  await p.setViewportSize({ width: 390, height: 700 });
  await p.waitForTimeout(150); // resize fires on the next frame
  check(!(await peek(p)).hidden, "a height-only resize closes the sheet");
  await p.setViewportSize({ width: 420, height: 700 });
  await p.waitForTimeout(150);
  check((await peek(p)).hidden, "a width resize leaves the card open");
  await p.close();

  // A planned end after the build month is current, and a period is current through its last month.
  // Now dates school from its first lane, not from its move to Secondary, and lists only what had
  // started by then; a lane with no list shows its sub.
  const nowLinks = Object.fromEntries(
    periods.flatMap((x) => x.now || []).map((n) => [n.title, n.url]),
  );
  for (const [now, want, since, list] of [
    [
      "2025-03",
      "Software Mansion|Technical School No. 7|Redacted",
      "Since Mar 2024|Since Sep 2020|Since Nov 2024",
      "It's a secret,Radon|ZSE nr 1, Kraków|Freelance",
    ],
    [
      "2026-06",
      "Software Mansion|Jagiellonian University|Kairos",
      "Since Mar 2024|Since Oct 2025|Since Mar 2026",
      "It's a secret,Argent,Diplomat,Radon|Applied Computer Science|Amperisk, co-founder",
    ],
  ]) {
    p = await open({}, AS_OF[now]);
    for (const sel of [".now-title", ".head.is-current .head-title"]) {
      const got = (await titles(p, sel)).join("|");
      check(got === want, `current in ${now} (${sel}): ${got}`);
    }
    const got = (await titles(p, ".now-since")).join("|");
    check(got === since, `Now in ${now} dates the lanes ${got}`);
    const lists = await p.evaluate(() =>
      [...document.querySelectorAll(".now-lanes > li")].map((li) => {
        const a = [...li.querySelectorAll(".now-list a")];
        return a.length
          ? a.map((e) => [e.textContent, e.getAttribute("href")])
          : li.querySelector(".now-sub")?.textContent;
      }),
    );
    const shown = lists
      .map((l) => (Array.isArray(l) ? l.map(([t]) => t).join() : l))
      .join("|");
    check(shown === list, `Now in ${now} lists ${shown}`);
    const misled = lists
      .flatMap((l) => (Array.isArray(l) ? l : []))
      .filter(([t, href]) => nowLinks[t] !== href);
    check(!misled.length, `Now in ${now} links ${misled.join(" ")}`);
    await p.close();
  }
  // The redacted name, even as the current period, keeps to one line and its own lane on phones.
  for (const width of [320, 360, 390]) {
    p = await open(
      { viewport: { width, height: 800 }, isMobile: true, hasTouch: true },
      AS_OF["2025-03"],
    );
    const bad = await p.$$eval(
      ".redacted",
      (es) =>
        es.filter((e) => {
          const cell = e.closest(".cell, li, article, .event");
          return (
            e.getClientRects().length > 1 ||
            (cell &&
              e.getBoundingClientRect().right >
                cell.getBoundingClientRect().right + 0.5)
          );
        }).length,
    );
    check(
      !bad,
      `${bad} redacted names break or leave their lane at ${width}px`,
    );
    await p.close();
  }
  // As of a past month: photos that only later milestones show appear nowhere (not in a card,
  // nor in the viewer), and every milestone due has a dot whose card shows the photos it lists.
  // In August 2024, rngh's first photo belongs to both a due and a later milestone.
  let later = 0;
  for (const now of ["2026-06", "2024-08"]) {
    p = await open({}, AS_OF[now]);
    await p.keyboard.press("Tab");
    const future = await p.evaluate(
      ([NOW, items]) => {
        const m = (s) => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1;
        const sm = (src) => src.replace(/\.webp$/, "-sm.webp");
        const roots = [
          document,
          ...[...document.querySelectorAll("template")].map((t) => t.content),
        ];
        const shown = new Set([
          ...roots.flatMap((r) =>
            [...r.querySelectorAll("img[src], a.shot")].map(
              (e) => e.getAttribute("src") || e.getAttribute("href"),
            ),
          ),
          ...Object.values(
            JSON.parse(document.getElementById("photos").textContent),
          ).flatMap((x) => x.images.map((im) => im.src)),
        ]);
        const leaks = [];
        const wrong = [];
        const later = new Set();
        let dots = 0;
        for (const it of items) {
          if (m(it.date) > NOW) continue;
          dots += (it.milestones || [it]).filter(
            (x) => m(x.date) <= NOW,
          ).length;
          if (!it.milestones) continue;
          const due = it.milestones.filter((x) => m(x.date) <= NOW);
          const dueShots = new Set(due.flatMap((x) => x.images || []));
          for (const x of it.milestones)
            if (m(x.date) > NOW)
              for (const i of x.images || [])
                if (!dueShots.has(i)) {
                  later.add(it.images[i].src);
                  if (
                    [it.images[i].src, sm(it.images[i].src)].some((s) =>
                      shown.has(s),
                    )
                  )
                    leaks.push(it.images[i].src);
                }
          due.forEach((x, k) => {
            const d = document.querySelector(`.tl [data-dot="${it.id}.${k}"]`);
            if (!d) return wrong.push(`${it.id}.${k} (no dot)`);
            if (!x.images?.length) return;
            d.focus({ preventScroll: true });
            const got = [...document.querySelectorAll(".peek .shot img")].map(
              (i) => i.getAttribute("src"),
            );
            const want = x.images
              .slice(0, got.length)
              .map((i) => sm(it.images[i].src));
            if (!got.length || got.join() !== want.join())
              wrong.push(`${it.id}.${k}`);
          });
        }
        return {
          leaks,
          wrong,
          later: later.size,
          dots: [document.querySelectorAll(".tl .pin").length, dots],
        };
      },
      [month(now), items],
    );
    later += future.later;
    check(
      !future.leaks.length,
      `${now} photos of later milestones shown: ${future.leaks.slice(0, 3)}`,
    );
    check(
      !future.wrong.length,
      `${now} milestone cards: ${future.wrong.slice(0, 3)}`,
    );
    check(
      future.dots[0] === future.dots[1],
      `${now}: ${future.dots[0]} timeline dots, expected ${future.dots[1]}`,
    );
    await p.close();
  }
  check(
    later > 3,
    `the dates checked hide only ${later} photos; the check needs dates that hide more`,
  );
  // A startup is listed from the month it ended, not while it's under way.
  let underway = 0;
  for (const [now, url] of Object.entries(AS_OF)) {
    const m = month(now);
    underway += ventures.filter(
      (v) => month(v.start) <= m && month(v.end) > m,
    ).length;
    const expected = ventures
      .filter((v) => month(v.end) <= m)
      .sort((a, b) => month(b.end) - month(a.end))
      .map((v) => `venture-${v.id}`)
      .join();
    p = await open({}, url);
    const listed = await p.$$eval(".venture", (es) =>
      es.map((e) => e.id).join(),
    );
    check(
      listed === expected,
      `${now}: Startups lists ${listed || "nothing"}, expected ${expected || "nothing"}`,
    );
    await p.close();
  }
  check(
    underway > 0,
    "no startup is under way in the months checked; the check needs one that is",
  );
  // Before an item's first milestone it isn't on the page: whatever Projects and Events list has a dot.
  p = await open({}, AS_OF["2022-05"]);
  const undotted = await p.evaluate(() =>
    [
      ...document.querySelectorAll(
        "#projects .tile[id], #projects .plain li[id], #events .event[id]",
      ),
    ]
      .map((e) => e.id)
      .filter((id) => !document.querySelector(`.tl [data-dot^="${id}."]`)),
  );
  check(!undotted.length, `listed without a timeline dot: ${undotted}`);
  // Its period's card still says what the period was.
  await p.keyboard.press("Tab");
  const gunmo = await p.evaluate(() => {
    [...document.querySelectorAll(".tl .head")]
      .find((h) => h.textContent.includes("gunmo"))
      .focus();
    return document.querySelector(".peek .peek-text").textContent.trim();
  });
  check(
    gunmo === byId.gunmo.text,
    `the card of a period whose item has no dot yet reads "${gunmo}"`,
  );
  await p.close();
  // Projects leaves no gap in a row that isn't the last, at any width above a phone's.
  p = await open();
  const gaps = [];
  for (let width = 641; width <= 1920; width += 8) {
    await p.setViewportSize({ width, height: 900 });
    const short = await p.evaluate(() => {
      const tiles = [...document.querySelectorAll("#projects .tiles > .tile")];
      const cols = getComputedStyle(
        tiles[0].parentElement,
      ).gridTemplateColumns.split(" ").length;
      const rows = new Map();
      for (const t of tiles) {
        const top = Math.round(t.getBoundingClientRect().top);
        rows.set(
          top,
          (rows.get(top) || 0) + (t.classList.contains("is-feature") ? 2 : 1),
        );
      }
      return [...rows.values()].slice(0, -1).some((n) => n < cols);
    });
    if (short) gaps.push(width);
  }
  check(
    !gaps.length,
    `Projects has a row with a gap at ${gaps.length} widths, from ${gaps[0]}px`,
  );
  // A hovered ring dot's label takes the lane's colour, like any other dot's.
  await p.setViewportSize({ width: 1280, height: 900 });
  const hovered = [];
  const ringLane = await p
    .locator(".tl .pin[data-dot]:has(.is-agents)")
    .first()
    .getAttribute("data-lane");
  for (const sel of [
    `.tl .pin[data-dot][data-lane="${ringLane}"]:has(.is-agents)`,
    `.tl .pin[data-dot][data-lane="${ringLane}"]:not(:has(.is-agents))`,
  ]) {
    const dot = p.locator(sel).first();
    await dot.scrollIntoViewIfNeeded();
    const b = await dot.locator(".pin-label").boundingBox();
    await p.mouse.move(b.x - 40, b.y - 40);
    await p.mouse.move(b.x + 4, b.y + b.height / 2, { steps: 5 });
    hovered.push(
      await dot.evaluate((d) => [
        d.dataset.dot,
        getComputedStyle(d.querySelector(".pin-label")).color,
      ]),
    );
  }
  check(
    hovered[0][1] === hovered[1][1],
    `hovered labels: ${JSON.stringify(hovered)}`,
  );
  await p.close();
  // One dot at a time is marked expanded, and none once its card closes; leaving the timeline closes it.
  p = await open();
  await p.keyboard.press("Tab");
  const marked = await p.evaluate(() => {
    const [a, b] = document.querySelectorAll(".tl .pin[data-dot]");
    a.focus();
    b.focus();
    return [
      b.dataset.dot,
      [...document.querySelectorAll("[aria-expanded]")]
        .map((e) => e.dataset.dot)
        .join(),
    ];
  });
  check(
    marked[0] === marked[1],
    `marked expanded after moving to ${marked[0]}: ${marked[1]}`,
  );
  await p.keyboard.press("Escape");
  check(
    !(await p.evaluate(() => document.querySelector("[aria-expanded]"))),
    "a closed card leaves its dot marked",
  );
  await p.evaluate(() =>
    [...document.querySelectorAll(".tl .pin[data-dot], .tl .head")]
      .at(-1)
      .focus(),
  );
  for (
    let i = 0;
    i < 20 &&
    !(await p.evaluate(() => document.activeElement.closest("#projects")));
    i++
  )
    await p.keyboard.press("Tab");
  check(
    await p.evaluate(
      () =>
        !!document.activeElement.closest("#projects") &&
        document.querySelector(".peek").hidden,
    ),
    "Tab from the timeline into Projects leaves the card open",
  );
  await p.close();
  // Back onto the open card's own dot, a card that scrolls keeps its place.
  p = await open({ viewport: { width: 1000, height: 420 } });
  await p.keyboard.press("Tab");
  const capped = await p.evaluate(() => {
    const d = [...document.querySelectorAll(".tl .pin[data-dot]")].find((d) => {
      d.focus();
      return document.querySelector(".peek").style.maxHeight;
    });
    return d.dataset.dot;
  });
  await p.keyboard.press("Escape");
  await p.evaluate(() => document.activeElement.blur());
  const own = p.locator(`.tl [data-dot="${capped}"]`);
  await own.scrollIntoViewIfNeeded();
  const [label, mark] = [
    await own.locator(".pin-label").boundingBox(),
    await own.locator(".mark").boundingBox(),
  ];
  await p.mouse.move(label.x + 4, label.y + label.height / 2, { steps: 5 });
  await p.evaluate(() => (document.querySelector(".peek").scrollTop = 60));
  await p.mouse.move(mark.x + mark.width / 2, mark.y + mark.height / 2, {
    steps: 3,
  });
  await p.mouse.move(label.x + 6, label.y + label.height / 2, { steps: 3 });
  await p.waitForTimeout(400);
  check(
    (await p.evaluate(() => document.querySelector(".peek").scrollTop)) === 60,
    `${capped}'s card scrolled back to the top when the mouse crossed its dot`,
  );
  await p.close();
  // The viewer: stepping from its caption link keeps focus inside, closed it ignores arrow keys, and a
  // modified click leaves the photo to the browser.
  p = await open();
  await p.locator("#jet-engine .shot").first().click();
  await p.evaluate(() =>
    document.querySelector(".lightbox figcaption a").focus(),
  );
  await p.keyboard.press("ArrowRight");
  check(
    await p.evaluate(() => document.activeElement.matches(".lightbox-close")),
    "stepping from the caption link drops focus out of the viewer",
  );
  await p.keyboard.press("Escape");
  await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press("ArrowRight");
  check(
    !(await p.evaluate(() => document.querySelector(".lightbox").open)),
    "ArrowRight on the page reopens the viewer",
  );
  await p.evaluate(() => document.querySelector(".lightbox").close()); // if it reopened, out of the way of the click below
  await p
    .locator("#jet-engine .shot")
    .first()
    .click({ modifiers: ["Control"] });
  check(
    !(await p.evaluate(() => document.querySelector(".lightbox").open)),
    "Ctrl-click opens the viewer",
  );
  for (const q of p.context().pages()) if (q !== p) await q.close();
  await p.close();
  // A caption with a long domain in it wraps on the narrowest phone instead of widening the viewer.
  p = await open({ viewport: { width: 320, height: 640 } });
  await p.locator("#appcontrolbench .shot").first().click();
  const wider = await p.evaluate(() => {
    const d = document.querySelector(".lightbox");
    return d.scrollWidth - d.clientWidth;
  });
  check(!wider, `the viewer scrolls sideways by ${wider}px at 320px`);
  await p.close();
  // With a classic scrollbar (Windows, Linux), the open viewer covers the whole window, nothing
  // scrolls sideways, and the page behind keeps its width.
  const bars = await chromium.launch({
    executablePath: CHROMIUM,
    ignoreDefaultArgs: ["--hide-scrollbars"],
  });
  p = await bars.newPage({ viewport: { width: 1280, height: 900 } });
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(SITE);
  const mainWidth = () =>
    p.evaluate(
      () => document.querySelector("main").getBoundingClientRect().width,
    );
  const wide = await mainWidth();
  const viewport = await p.evaluate(() => document.documentElement.clientWidth);
  await p.locator("#jet-engine .shot").first().click();
  check(
    (await mainWidth()) === wide,
    `opening the viewer reflows the page behind from ${wide}px to ${await mainWidth()}px`,
  );
  const span = await p.evaluate(() => [
    document.querySelector(".lightbox").getBoundingClientRect().width,
    document.documentElement.scrollWidth,
  ]);
  check(
    viewport < 1280 && span[0] === 1280 && span[1] === 1280,
    `the open viewer is ${span[0]}px wide, the page ${span[1]}px, in a 1280px window`,
  );
  await p.keyboard.press("Escape");
  // Near the bottom of the window, cards keep their 8px margin: measured where they'd run past
  // the page, they'd add a scrollbar there and land above it.
  const margins = [];
  for (let i = 0; i < 3; i++) {
    const at = await p.evaluate((i) => {
      const d = document.querySelectorAll('.tl .pin[data-lane="3"]')[i];
      scrollTo({
        top: scrollY + d.getBoundingClientRect().top - 820,
        behavior: "instant",
      });
      const r = d.getBoundingClientRect();
      return [r.left + 6, r.top + r.height / 2];
    }, i);
    await p.mouse.move(at[0], at[1]);
    await p.waitForTimeout(200);
    margins.push(
      await p.evaluate(() =>
        Math.round(
          document.documentElement.clientHeight -
            document.querySelector(".peek").getBoundingClientRect().bottom,
        ),
      ),
    );
    await p.mouse.move(2, 2);
    await p.waitForTimeout(400);
  }
  check(
    margins.every((g) => g === 8),
    `with a classic scrollbar, cards near the bottom of the window end ${margins}px above it, not 8`,
  );
  // A card over its stop ends just above it, even capped to the room there, where its scrollbar
  // narrows the photos and it comes out shorter.
  await p.setViewportSize({ width: 800, height: 600 });
  await p.keyboard.press("Tab");
  const over = await p.evaluate(() => {
    const off = [];
    let n = 0;
    for (const pin of document.querySelectorAll(".tl .pin")) {
      scrollBy({
        top: pin.getBoundingClientRect().top - 485,
        behavior: "instant",
      });
      pin.focus();
      const k = document.querySelector(".peek");
      const [c, r] = [k.getBoundingClientRect(), pin.getBoundingClientRect()];
      if (c.bottom > r.top) continue;
      n += k.style.maxHeight !== "";
      if (Math.abs(r.top - c.bottom - 6) > 1)
        off.push(`${pin.dataset.dot} (${Math.round(r.top - c.bottom)}px)`);
    }
    return { n, off };
  });
  check(
    over.n && !over.off.length,
    `with a classic scrollbar, cards over their stops end too far above them: ${over.off.join(", ")} (${over.n} capped)`,
  );
  await bars.close();
  // An item id may start with a digit: tsp renamed 2opt-tsp in the page, before its script runs.
  p = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(() =>
    document.addEventListener("readystatechange", () => {
      if (document.readyState !== "interactive") return; // parsed; module scripts run next
      const json = document.getElementById("photos");
      const photos = JSON.parse(json.textContent);
      photos["2opt-tsp"] = photos.tsp;
      delete photos.tsp;
      json.textContent = JSON.stringify(photos);
      const roots = [
        document,
        ...[...document.querySelectorAll("template")].map((t) => t.content),
      ];
      // An attribute naming the item, or one of its dots ("tsp.0").
      const rename = (attr, from, to) => {
        for (const r of roots)
          for (const e of r.querySelectorAll(`[${attr}]`)) {
            const v = e.getAttribute(attr);
            if (v === from || v.startsWith(`${from}.`))
              e.setAttribute(attr, to + v.slice(from.length));
          }
      };
      rename("id", "tsp", "2opt-tsp");
      rename("href", "#tsp", "#2opt-tsp");
      for (const attr of ["data-item", "data-dot", "data-card"])
        rename(attr, "tsp", "2opt-tsp");
    }),
  );
  await p.goto(SITE);
  await p.locator('#projects .shot[data-item="2opt-tsp"]').first().click();
  check(
    (await cap())?.includes(await text(p, byId.tsp.title)),
    `a photo of item 2opt-tsp opens no viewer: ${await cap()}`,
  );
  await p.locator(".lightbox figcaption a").click();
  check(
    (await p.evaluate(() => location.hash)) === "#2opt-tsp" &&
      !(await p.evaluate(() => document.querySelector(".lightbox").open)),
    "the viewer's link to item 2opt-tsp does not lead to it",
  );
  const tsp = p.locator('.tl [data-dot="2opt-tsp.0"]');
  await tsp.scrollIntoViewIfNeeded();
  await tsp.hover();
  check(
    (await peek(p)).title === (await text(p, byId.tsp.title)),
    `the dot of item 2opt-tsp opens no card: ${JSON.stringify(await peek(p))}`,
  );
  await p.close();

  check(!errors.length, `console errors: ${errors.join(" | ")}`);
  await browser.close();
  console.log(failed ? `${failed} problems` : "ok: interactions");
  process.exit(failed ? 1 : 0);
})();
