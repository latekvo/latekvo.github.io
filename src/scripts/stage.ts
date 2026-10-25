// The hero disc: a pan-able, spring-driven object with snap points, and an
// "agent" that drives it with Argent-style gesture calls while you're idle.

interface Vec {
  x: number;
  y: number;
}

interface Spring {
  stiffness: number;
  damping: number;
}

interface Grab {
  kind: "human" | "agent";
  pointerId?: number;
  origin: Vec;
  offset: Vec;
  active: boolean;
  samples: { t: number; x: number; y: number }[];
}

interface Swipe {
  from: Vec;
  to: Vec;
  start: number;
  duration: number;
  target: number;
}

// Index of the snap point the agent's opening swipe lands on (over "Ig").
const FIRST_SWIPE_TO = 3;

const SNAP: Spring = { stiffness: 220, damping: 21 };
const SNAP_CALM: Spring = { stiffness: 220, damping: 2 * Math.sqrt(220) };
const PRESS: Spring = { stiffness: 700, damping: 30 };
const PRESS_CALM: Spring = { stiffness: 700, damping: 2 * Math.sqrt(700) };
const PRESSED_SCALE = 0.94;
const STEP = 1 / 240;
const ACTIVATE_PX = 4;
const VELOCITY_WINDOW_MS = 90;
const STALE_RELEASE_MS = 60;
// Seconds of travel a release velocity is projected over when picking the snap
// point, so a flick lands where it's thrown rather than where the finger lifts.
const PROJECTION_S = 0.24;
const AGENT_FIRST_MS = 900;
const AGENT_IDLE_MS = 6000;
const SWIPE_MS = 300;
const TAP_MS = 110;
const READOUT_MS = 60;

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

const fmt = (n: number) => n.toFixed(2);
const signed = (n: number) =>
  ((n < 0 ? "−" : "+") + Math.abs(Math.round(n))).padStart(6);
const band = (over: number, dim: number) =>
  dim * (1 - 1 / ((over * 0.55) / dim + 1));
const rubber = (value: number, min: number, max: number, dim: number) =>
  value < min
    ? min - band(min - value, dim)
    : value > max
      ? max + band(value - max, dim)
      : value;
const easeIn = (t: number) => t * t * (1.4 - 0.4 * t);

export function mountStage(stage: HTMLElement) {
  const disc = stage.querySelector<HTMLElement>("[data-disc]")!;
  const hit = stage.querySelector<HTMLButtonElement>("[data-hit]")!;
  const lens = stage.querySelector<HTMLElement>("[data-lens]")!;
  const touch = stage.querySelector<HTMLElement>("[data-touch]")!;
  const readouts = [...stage.querySelectorAll<HTMLElement>("[data-readout]")];
  // Snap points are laid out by CSS (Stage.astro); the first is home.
  const probes = [...stage.querySelectorAll<HTMLElement>("[data-anchor]")];

  let width = 0;
  let height = 0;
  let radius = 0;
  let anchors: Vec[] = [];
  let target = 0;
  const p: Vec = { x: 0, y: 0 };
  const v: Vec = { x: 0, y: 0 };
  let press = 1;
  let pressV = 0;
  let pressTarget = 1;
  let stretch = 0;
  let angle = 0;

  let grab: Grab | null = null;
  let swipe: Swipe | null = null;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let visible = true;
  let agentTimer = 0;
  let agentAfter = 0;
  let lastReadout = 0;

  const calm = () => reduceMotion.matches;

  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    radius = disc.offsetWidth / 2;
    anchors = probes.map((el) => ({ x: el.offsetLeft, y: el.offsetTop }));
  }

  function settle() {
    measure();
    if (grab || swipe) return;
    p.x = anchors[target]!.x;
    p.y = anchors[target]!.y;
    v.x = v.y = 0;
    render();
  }

  function local(e: PointerEvent): Vec {
    const rect = stage.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function say(who: "agent" | "you", msg: string) {
    for (const el of readouts) {
      el.querySelector<HTMLElement>("[data-who]")!.dataset.who = who;
      el.querySelector<HTMLElement>("[data-who]")!.textContent = who;
      el.querySelector<HTMLElement>("[data-msg]")!.textContent = msg;
    }
  }

  // ---- simulation ---------------------------------------------------------

  function wake() {
    if (!raf) {
      last = performance.now();
      acc = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  // `frameTime` (vsync) paces the integrator. Gesture samples are stamped on
  // the performance.now() clock: event timestamps for pointers, the current
  // time for the agent.
  function frame(frameTime: number) {
    acc += Math.min((frameTime - last) / 1000, 1 / 30);
    last = frameTime;
    const now = performance.now();
    if (swipe) driveSwipe(now);
    const newest = grab?.samples[grab.samples.length - 1];
    if (grab?.active && newest && now - newest.t > STALE_RELEASE_MS) {
      v.x = v.y = 0;
    }
    while (acc >= STEP) {
      step(STEP);
      acc -= STEP;
    }
    render();
    if (
      grab?.kind === "human" &&
      grab.active &&
      now - lastReadout > READOUT_MS
    ) {
      lastReadout = now;
      say("you", `Pan  ACTIVE  vx ${signed(v.x)}  vy ${signed(v.y)} px/s`);
    }
    raf = isAtRest() ? 0 : requestAnimationFrame(frame);
  }

  function step(h: number) {
    if (!grab) {
      const s = calm() ? SNAP_CALM : SNAP;
      const a = anchors[target]!;
      v.x += (-s.stiffness * (p.x - a.x) - s.damping * v.x) * h;
      v.y += (-s.stiffness * (p.y - a.y) - s.damping * v.y) * h;
      p.x += v.x * h;
      p.y += v.y * h;
    }
    const ps = calm() ? PRESS_CALM : PRESS;
    pressV += (-ps.stiffness * (press - pressTarget) - ps.damping * pressV) * h;
    press += pressV * h;

    const speed = Math.hypot(v.x, v.y);
    const goal = calm() ? 0 : Math.min(speed / 5200, 0.14);
    stretch += (goal - stretch) * (1 - Math.exp(-h * 22));
    if (speed > 60) angle = Math.atan2(v.y, v.x);
  }

  function isAtRest() {
    if (grab || swipe) return false;
    const a = anchors[target]!;
    const still =
      Math.abs(p.x - a.x) < 0.05 &&
      Math.abs(p.y - a.y) < 0.05 &&
      Math.hypot(v.x, v.y) < 0.5 &&
      Math.abs(press - pressTarget) < 0.0005 &&
      Math.abs(pressV) < 0.005 &&
      stretch < 0.0005;
    if (still) {
      p.x = a.x;
      p.y = a.y;
      v.x = v.y = 0;
      press = pressTarget;
      pressV = 0;
      stretch = 0;
      render();
    }
    return still;
  }

  function render() {
    const deg = (angle * 180) / Math.PI;
    const m = new DOMMatrix().translateSelf(p.x, p.y);
    if (stretch > 0.0005) {
      m.rotateSelf(deg)
        .scaleSelf(1 + stretch, 1 / (1 + stretch))
        .rotateSelf(-deg);
    }
    m.scaleSelf(press, press).translateSelf(-radius, -radius);
    disc.style.transform = m.toString();
    lens.style.transform = m.inverse().toString();
  }

  // ---- gestures -------------------------------------------------------------

  // Grabbing catches the disc: it stops dead under the finger.
  function begin(kind: Grab["kind"], at: Vec, t: number, pointerId?: number) {
    grab = {
      kind,
      pointerId,
      origin: at,
      offset: { x: p.x - at.x, y: p.y - at.y },
      active: false,
      samples: [{ t, x: p.x, y: p.y }],
    };
    v.x = v.y = 0;
    pressTarget = PRESSED_SCALE;
    wake();
  }

  function move(at: Vec, t: number) {
    if (!grab) return;
    if (
      !grab.active &&
      Math.hypot(at.x - grab.origin.x, at.y - grab.origin.y) > ACTIVATE_PX
    ) {
      grab.active = true;
    }
    if (!grab.active) return;
    p.x = rubber(at.x + grab.offset.x, 0, width, radius);
    p.y = rubber(at.y + grab.offset.y, 0, height, radius);
    const samples = grab.samples;
    samples.push({ t, x: p.x, y: p.y });
    while (samples.length > 2 && t - samples[0]!.t > VELOCITY_WINDOW_MS) {
      samples.shift();
    }
    const first = samples[0]!;
    const dt = (t - first.t) / 1000;
    if (dt > 0.004) {
      v.x = (p.x - first.x) / dt;
      v.y = (p.y - first.y) / dt;
    }
  }

  function nearestAnchor(at: Vec) {
    let best = 0;
    let bestDist = Infinity;
    anchors.forEach((a, i) => {
      const d = Math.hypot(a.x - at.x, a.y - at.y);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }

  function end(now: number, forcedTarget?: number) {
    if (!grab) return;
    const g = grab;
    grab = null;
    pressTarget = 1;
    const newest = g.samples[g.samples.length - 1]!;
    if (!g.active || now - newest.t > STALE_RELEASE_MS) {
      v.x = v.y = 0;
    }
    if (g.active) {
      const projected = {
        x: p.x + v.x * PROJECTION_S,
        y: p.y + v.y * PROJECTION_S,
      };
      target = forcedTarget ?? nearestAnchor(projected);
    }
    if (g.kind === "human") {
      const speed = Math.round(Math.hypot(v.x, v.y));
      say(
        "you",
        g.active
          ? `Pan  END  ${speed} px/s  → snap ${target}`
          : "Tap  END  → press feedback",
      );
    }
    wake();
  }

  hit.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || grab?.kind === "human") return;
    cancelAgent();
    hit.setPointerCapture(e.pointerId);
    begin("human", local(e), e.timeStamp, e.pointerId);
    say("you", "Pan  BEGAN");
  });

  // Keep a mouse drag from focusing the button, so Space and arrows still
  // scroll the page afterwards.
  hit.addEventListener("mousedown", (e) => e.preventDefault());

  hit.addEventListener("pointermove", (e) => {
    if (grab?.kind !== "human" || grab.pointerId !== e.pointerId) return;
    const events = e.getCoalescedEvents?.() ?? [];
    for (const ce of events.length ? events : [e]) {
      move(local(ce), ce.timeStamp);
    }
    wake();
  });

  const release = (e: PointerEvent) => {
    if (grab?.kind !== "human" || grab.pointerId !== e.pointerId) return;
    end(e.timeStamp);
    holdAgent(AGENT_IDLE_MS);
  };
  hit.addEventListener("pointerup", release);
  hit.addEventListener("pointercancel", release);

  // Keyboard: Enter/Space throws to the next snap point, arrows aim at the
  // nearest snap point in that direction (or bump against the edge).
  function throwTo(next: number, via: string) {
    cancelAgent();
    const a = anchors[next]!;
    const d = Math.hypot(a.x - p.x, a.y - p.y) || 1;
    const kick = calm() ? 0 : 900;
    v.x += ((a.x - p.x) / d) * kick;
    v.y += ((a.y - p.y) / d) * kick;
    target = next;
    say("you", `${via}  → snap ${next}`);
    holdAgent(AGENT_IDLE_MS);
    wake();
  }

  // Keyboard activation arrives as a click with detail 0; pointer taps are
  // handled by the pointer listeners above.
  let activationKey = "Enter";
  hit.addEventListener("click", (e) => {
    if (e.detail !== 0 || grab?.kind === "human") return;
    throwTo((target + 1) % anchors.length, `Key  ${activationKey}`);
  });

  const ARROWS: Record<string, Vec> = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
  };

  hit.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      activationKey = e.key === " " ? "Space" : e.key;
    }
    const dir = ARROWS[e.key];
    if (!dir) return;
    e.preventDefault();
    if (grab?.kind === "human") return;
    cancelAgent();
    const from = anchors[target]!;
    let best = -1;
    let bestDist = Infinity;
    anchors.forEach((a, i) => {
      const dx = a.x - from.x;
      const dy = a.y - from.y;
      const d = Math.hypot(dx, dy);
      if (i !== target && (dx * dir.x + dy * dir.y) / d > 0.5 && d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    if (best >= 0) {
      throwTo(best, `Key  ${e.key}`);
    } else {
      if (!calm()) {
        v.x += dir.x * 700;
        v.y += dir.y * 700;
      }
      say("you", `Key  ${e.key}  → edge`);
      holdAgent(AGENT_IDLE_MS);
      wake();
    }
  });

  // ---- agent ----------------------------------------------------------------

  const canAgentAct = () =>
    !calm() && visible && !document.hidden && !grab && !swipe;

  // Waits out any hold set by human input.
  function scheduleAgent(ms: number) {
    clearTimeout(agentTimer);
    const wait = Math.max(ms, agentAfter - performance.now());
    agentTimer = window.setTimeout(agentAct, wait);
  }

  function holdAgent(ms: number) {
    agentAfter = performance.now() + ms;
    scheduleAgent(ms);
  }

  function cancelAgent() {
    swipe = null;
    touch.classList.remove("down");
    if (grab?.kind === "agent") {
      grab = null;
      pressTarget = 1;
    }
  }

  function placeTouch(at: Vec) {
    touch.style.transform = `translate(${at.x}px, ${at.y}px)`;
  }

  function norm(at: Vec) {
    return {
      x: fmt(Math.min(Math.max(at.x / width, 0), 1)),
      y: fmt(Math.min(Math.max(at.y / height, 0), 1)),
    };
  }

  let acted = 0;
  let lastWasTap = false;

  // Timers can fire a fraction of a millisecond early, so a hold that hasn't
  // quite run out is waited out again. Any other blocker (a hidden tab,
  // scrolling away, a human gesture, reduced motion) reschedules when it clears.
  function agentAct() {
    if (performance.now() < agentAfter) return scheduleAgent(1);
    if (!canAgentAct()) return;
    const jitter = () => (Math.random() - 0.5) * radius * 0.7;
    const from = { x: p.x + jitter(), y: p.y + jitter() };

    const tap = acted > 0 && !lastWasTap && Math.random() < 0.3;
    acted++;
    lastWasTap = tap;
    if (tap) {
      const n = norm(from);
      say("agent", `gesture-tap { x: ${n.x}, y: ${n.y} }`);
      placeTouch(from);
      touch.classList.add("down");
      begin("agent", from, performance.now());
      window.setTimeout(() => {
        if (grab?.kind !== "agent") return;
        touch.classList.remove("down");
        end(performance.now());
        scheduleAgent(1600 + Math.random() * 900);
      }, TAP_MS);
      return;
    }
    // The opening move carries the disc onto the other half of the name.
    const choices = anchors.map((_, i) => i).filter((i) => i !== target);
    const next =
      acted === 1 && target !== FIRST_SWIPE_TO
        ? FIRST_SWIPE_TO
        : choices[Math.floor(Math.random() * choices.length)]!;
    const a = anchors[next]!;
    const reach = 0.42 + Math.random() * 0.12;
    const to = {
      x: from.x + (a.x - p.x) * reach,
      y: from.y + (a.y - p.y) * reach,
    };
    const f = norm(from);
    const t = norm(to);
    say(
      "agent",
      `gesture-swipe { fromX: ${f.x}, fromY: ${f.y}, toX: ${t.x}, toY: ${t.y}, durationMs: ${SWIPE_MS} }`,
    );
    placeTouch(from);
    touch.classList.add("down");
    begin("agent", from, performance.now());
    swipe = {
      from,
      to,
      start: performance.now() + 90,
      duration: SWIPE_MS,
      target: next,
    };
  }

  function driveSwipe(now: number) {
    const s = swipe!;
    const t = Math.min(Math.max((now - s.start) / s.duration, 0), 1);
    const k = easeIn(t);
    const at = {
      x: s.from.x + (s.to.x - s.from.x) * k,
      y: s.from.y + (s.to.y - s.from.y) * k,
    };
    placeTouch(at);
    move(at, now);
    if (t >= 1) {
      swipe = null;
      touch.classList.remove("down");
      end(now, s.target);
      scheduleAgent(2300 + Math.random() * 1100);
    }
  }

  // ---- lifecycle ------------------------------------------------------------

  new ResizeObserver(settle).observe(stage);

  new IntersectionObserver(
    ([entry]) => {
      visible = entry!.isIntersecting;
      if (visible) scheduleAgent(AGENT_FIRST_MS);
    },
    { threshold: 0.25 },
  ).observe(stage);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) scheduleAgent(AGENT_FIRST_MS);
  });

  reduceMotion.addEventListener("change", () => {
    if (calm()) cancelAgent();
    else scheduleAgent(AGENT_FIRST_MS);
  });

  settle();
  if (calm()) say("you", "Pan  UNDETERMINED");
  document.fonts.ready.then(() => scheduleAgent(AGENT_FIRST_MS));
}
