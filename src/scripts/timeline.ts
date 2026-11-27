// The timeline's card (on hover, keyboard focus or tap) and the photo viewer. Cards are the
// templates Timeline.astro renders; the viewer's photos are the JSON Viewer.astro writes.

interface Photo {
  src: string;
  alt: string;
  caption?: string;
}

const photos: Record<string, { title: string; images: Photo[] }> = JSON.parse(
  document.getElementById("photos")!.textContent!,
);
const cards = new Map(
  [
    ...document.querySelectorAll<HTMLTemplateElement>("template[data-card]"),
  ].map((t) => [t.dataset.card!, t]),
);
const peek = document.querySelector<HTMLElement>(".peek")!;
const dlg = document.querySelector<HTMLDialogElement>(".lightbox")!;

let peekFor: HTMLElement | null = null;
let hideTimer: number | undefined;
let switchTimer: number | undefined;
let pointer = "mouse"; // type of the last pointerdown; click events don't carry it everywhere
let still = ""; // where the mouse last moved
let quiet = false;
let showing: [string, number] | undefined;
let settling: HTMLElement | null = null; // a focused stop whose card waits for focus to scroll it in
let settleTimer: number | undefined;

const el = (t: EventTarget | null) => (t instanceof Element ? t : null);
const peekTarget = (t: EventTarget | null) =>
  el(t)?.closest<HTMLElement>(".tl .pin[data-dot], .tl .head") ?? null;
// Phones' card: a sheet along the bottom of the screen (see timeline.css).
const sheet = () => getComputedStyle(peek).position === "fixed";
// Where focus scrolls a stop to: its scroll margin below the top, and above the bottom edge, give
// or take the fraction of a pixel that scrolling can't move.
const inView = (
  t: HTMLElement,
  top = parseFloat(getComputedStyle(t).scrollMarginTop),
) => {
  const r = t.getBoundingClientRect();
  return (
    r.top >= top - 1 && r.bottom <= document.documentElement.clientHeight + 1
  );
};
const esc = (text: string) =>
  text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function showPeek(target: HTMLElement) {
  clearTimeout(hideTimer);
  clearTimeout(switchTimer);
  if (peekFor !== target) {
    peekFor?.removeAttribute("aria-expanded");
    peekFor = target;
    const key = target.dataset.dot ?? `p${target.dataset.period}`;
    peek.replaceChildren(cards.get(key)!.content.cloneNode(true));
    target.setAttribute("aria-expanded", "true");
    target.after(peek); // next in tab order, so its links and photos are reachable from the keyboard
  }
  peek.hidden = false;
  peek.style.maxHeight = "";
  if (sheet()) {
    // The sheet sits where CSS puts it; scroll so it doesn't cover what it describes.
    const covered =
      target.getBoundingClientRect().bottom +
      8 -
      peek.getBoundingClientRect().top;
    if (covered > 0) scrollBy(0, covered);
    return;
  }
  // Measured fixed: where it sits, it may run past the page and add a scrollbar.
  peek.style.position = "fixed";
  const r = target.getBoundingClientRect();
  const vh = document.documentElement.clientHeight;
  const [w, h] = [peek.offsetWidth, peek.offsetHeight];
  peek.style.position = "";
  const tl = target.closest(".tl")!.getBoundingClientRect();
  const box = (peek.offsetParent as HTMLElement).getBoundingClientRect();
  // Beside the target (right, else left) and kept on screen; under or over it when neither side
  // has room. A card taller than the room it gets scrolls.
  let left =
    r.right + w + 12 <= tl.right
      ? r.right + 8
      : r.left - w - 8 >= tl.left
        ? r.left - w - 8
        : null;
  let top: number | undefined; // over the target: once its height is known
  let room: number;
  if (left !== null) {
    room = vh - 16;
    top = Math.max(8, Math.min(r.top - 6, vh - h - 8));
  } else {
    left = Math.max(tl.left, Math.min(r.left, tl.right - w));
    const [below, above] = [vh - r.bottom - 14, r.top - 14];
    const under = h <= below || below >= above;
    room = under ? below : above;
    if (under) top = r.bottom + 6;
  }
  if (h > room) peek.style.maxHeight = `${room}px`;
  // Capped, a card can come out shorter than the cap: its scrollbar narrows the photos.
  top ??= r.top - 6 - peek.offsetHeight;
  peek.style.left = `${left - box.left}px`;
  peek.style.top = `${top - box.top}px`;
}

function hidePeek() {
  clearTimeout(switchTimer);
  if (peek.hidden) return;
  peek.hidden = true;
  peekFor?.removeAttribute("aria-expanded");
  peekFor = null;
}

function hideSoon() {
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hidePeek, 300); // time to cross the gap into the card
}

function showShot(id: string, i: number) {
  const { title, images } = photos[id]!;
  const n = images.length;
  i = (i + n) % n;
  showing = [id, i];
  const im = images[i]!;
  Object.assign(dlg.querySelector("img")!, { src: im.src, alt: im.alt });
  dlg.querySelector("figcaption")!.innerHTML =
    `${im.caption || esc(im.alt)}<span><a href="#${id}">${title}</a>${n > 1 ? ` · ${i + 1}&nbsp;/&nbsp;${n}` : ""}</span>`;
  dlg.classList.toggle("is-single", n === 1);
  if (!dlg.open) {
    // The page behind holds still, padded for the scrollbar it loses so nothing shifts.
    const bar = innerWidth - document.documentElement.clientWidth;
    Object.assign(document.documentElement.style, {
      overflow: "hidden",
      paddingRight: `${bar}px`,
    });
    dlg.showModal();
  } else if (!dlg.contains(document.activeElement))
    dlg.querySelector<HTMLElement>(".lightbox-close")!.focus(); // was on the replaced caption link
}

dlg.addEventListener("close", () =>
  Object.assign(document.documentElement.style, {
    overflow: "",
    paddingRight: "",
  }),
);

document.addEventListener("click", (ev) => {
  const t = el(ev.target)!;
  if ((ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) && t.closest("a"))
    return; // new tab or window
  const thumb = t.closest<HTMLElement>(".shot");
  if (thumb) {
    ev.preventDefault();
    return showShot(thumb.dataset.item!, Number(thumb.dataset.i));
  }
  const target = peekTarget(t);
  const button = target?.tagName === "BUTTON"; // a period with nothing to link to
  // Touch has no hover, and a sheet opened by hovering would cover the dots below: the first tap
  // or click opens the card, a second one follows the link.
  const tap = ev.detail > 0 && (pointer !== "mouse" || sheet());
  if (target && peekFor !== target && (tap || button)) {
    ev.preventDefault();
    return showPeek(target);
  }
  if (button && !tap && ev.detail > 0) return; // a mouse opened it by hovering; Enter and taps toggle it
  if (
    !t.closest(".peek, .lightbox") ||
    t.closest(".peek-title a, .lightbox figcaption a")
  )
    hidePeek();
  if (!t.closest(".lightbox")) return;
  const step = t.closest<HTMLElement>("[data-step]");
  if (step && showing)
    showShot(showing[0], showing[1] + Number(step.dataset.step));
  else if (
    t === dlg ||
    t.matches(".lightbox figure") ||
    t.closest(".lightbox-close, figcaption a")
  )
    dlg.close();
});

addEventListener("keydown", (ev) => {
  const step = ({ ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[
    ev.key
  ];
  if (step && dlg.open && showing) showShot(showing[0], showing[1] + step);
  if (ev.key === "Escape" && peekFor && !dlg.open) {
    const from = peekFor;
    const inCard = peek.contains(document.activeElement);
    hidePeek();
    if (!inCard) return;
    quiet = true; // focus would otherwise reopen the card
    from.focus(); // from inside the hidden card, back to what it describes
    quiet = false;
  }
});

let width = innerWidth;
addEventListener("resize", () => {
  if (width !== (width = innerWidth)) hidePeek(); // height alone: a phone's URL bar
});

document.addEventListener("pointerdown", (ev) => (pointer = ev.pointerType));
// A tap outside closes the card here: iOS sends no click for taps on plain elements. A touch
// that scrolls ends in pointercancel, so scrolling leaves the card open.
document.addEventListener("pointerup", (ev) => {
  if (
    ev.pointerType !== "mouse" &&
    !el(ev.target)?.closest(".peek, .lightbox") &&
    !peekTarget(ev.target)
  )
    hidePeek();
});
// Scrolling (from keyboard focus, say) moves the page under a resting mouse and fires
// pointerover and pointerout where it last moved; only boundaries the mouse itself crosses count.
const moved = (ev: PointerEvent) =>
  ev.pointerType === "mouse" && `${ev.clientX},${ev.clientY}` !== still;
document.addEventListener(
  "pointermove",
  (ev) => (still = `${ev.clientX},${ev.clientY}`),
);
document.addEventListener("pointerover", (ev) => {
  if (!moved(ev) || sheet()) return;
  const t = peekTarget(ev.target);
  clearTimeout(switchTimer);
  // Another dot under a moving pointer may only be on its way into the open card.
  if (t && peekFor && t !== peekFor)
    switchTimer = setTimeout(() => showPeek(t), 120);
  else if (t && !peekFor) showPeek(t);
  else if (t || el(ev.target)?.closest(".peek")) clearTimeout(hideTimer); // re-placing the open card would reset its scroll
});
document.addEventListener("pointerout", (ev) => {
  if (!moved(ev) || sheet()) return;
  const to = el(ev.relatedTarget);
  if (to && peekTarget(ev.target)?.contains(to)) return; // between parts of one dot
  clearTimeout(switchTimer);
  if (
    peekFor &&
    !((to && peekFor.contains(to)) || to?.closest(".peek, .lightbox"))
  )
    hideSoon();
});
// Keyboard focus only: a tap's focus would open the card before its click, which then lands on
// the card.
document.addEventListener("focusin", (ev) => {
  if (quiet) return;
  const t = peekTarget(ev.target);
  if (t) {
    if (!t.matches(":focus-visible")) return;
    showPeek(t);
    settling = inView(t) ? null : t;
  } else if (!el(ev.target)?.closest(".peek, .lightbox")) hidePeek(); // a photo opened from the card returns to it
});
// Focus scrolls an out-of-view stop in after focusin, smoothly unless motion is reduced, so its
// card is placed again once that scroll ends with the stop in view. Other ends can come first: a
// wheel turned mid-way fires one while the scroll carries on, so an end counts once the page
// holds still for a frame after it; one from an earlier scroll can land before this one starts.
// Where scrollend isn't supported, a pause in scrolling stands in for it, which a slow device can
// mistake for the end.
function settle() {
  clearTimeout(settleTimer);
  if (!settling || settling !== peekFor) settling = null;
  // The sheet's own scroll can leave its stop short of the scroll margin: on screen will do.
  else if (inView(settling, sheet() ? 0 : undefined)) {
    showPeek(settling);
    settling = null;
  }
}
const scrollEnds = "onscrollend" in window;
addEventListener(
  scrollEnds ? "scrollend" : "scroll",
  () => {
    if (!settling) return;
    clearTimeout(settleTimer);
    if (!scrollEnds) {
      settleTimer = setTimeout(settle, 100);
      return;
    }
    const y = scrollY;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => scrollY === y && settle()),
    );
  },
  { passive: true },
);
