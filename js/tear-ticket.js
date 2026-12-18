/* -------------------------------------------------------------------------- */
/* Tear-off ticket                                                            */
/*                                                                            */
/* A port of the React Bits "TearTicket" idea to vanilla JS. The concert      */
/* gate's ticket has an "ADMIT ONE" stub; dragging it tears the stub off,     */
/* and the paper fibres along the perforation give way one by one.             */
/*                                                                            */
/* The physics is deliberately small: the stub rotates around a hinge at one  */
/* end of the tear line, the bridges between the perforations stretch as it   */
/* is pulled, and once they all snap the stub falls away.                     */
/* -------------------------------------------------------------------------- */

const TEAR_GRAVITY = 2400;

/* Build the perforated tear line: a run of holes with paper bridges between
 * them, plus the notches at either end. */
function buildTearGeometry(width, height, stubSize, radius, holes, holeSize, notch, roughness) {
  const main = width;
  const cross = height;
  const x = main - stubSize;
  const hr = holeSize / 2;
  const n = Math.max(1, Math.round(holes));
  const span = cross - 2 * notch;
  const bridge = Math.max(2, (span - n * holeSize) / (n + 1));

  // A tiny deterministic noise so the torn edge is not perfectly straight.
  let seed = n * 7919 + Math.round(cross);
  const random = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  const f = (v) => v.toFixed(2);
  const pt = (u, v) => `${f(u)},${f(v)}`;
  const arc = (r, sweep, u, v) => `A${f(r)},${f(r)} 0 0 ${sweep} ${pt(u, v)}`;

  const bridges = [];
  for (let i = 0; i <= n; i += 1) {
    const y0 = notch + i * (bridge + holeSize);
    const y1 = y0 + bridge;
    const steps = Math.max(2, Math.round(bridge / 2.2));
    const pts = [];
    for (let k = 1; k < steps; k += 1) {
      pts.push([x + (random() - 0.5) * 2 * roughness, y0 + (bridge * k) / steps]);
    }
    bridges.push({ y0, y1, mid: (y0 + y1) / 2, x, pts });
  }

  // The body: the outline of the ticket minus the stub.
  let body = `M${pt(radius, 0)}L${pt(x - notch, 0)}${arc(notch, 0, x, notch)}`;
  bridges.forEach((b, i) => {
    b.pts.forEach((p) => {
      body += `L${pt(p[0], p[1])}`;
    });
    body += `L${pt(x, b.y1)}`;
    if (i < n) body += arc(hr, 0, x, b.y1 + holeSize);
  });
  body += `${arc(notch, 0, x - notch, cross)}L${pt(radius, cross)}${arc(radius, 1, 0, cross - radius)}L${pt(0, radius)}${arc(radius, 1, radius, 0)}Z`;

  // The stub: the mirror image along the tear line.
  let stub = `M${pt(x + notch, 0)}L${pt(main - radius, 0)}${arc(radius, 1, main, radius)}L${pt(main, cross - radius)}${arc(radius, 1, main - radius, cross)}L${pt(x + notch, cross)}${arc(notch, 0, x, cross - notch)}`;
  for (let i = n; i >= 0; i -= 1) {
    const b = bridges[i];
    for (let k = b.pts.length - 1; k >= 0; k -= 1) stub += `L${pt(b.pts[k][0], b.pts[k][1])}`;
    stub += `L${pt(x, b.y0)}`;
    if (i > 0) stub += arc(hr, 0, x, b.y0 - holeSize);
  }
  stub += `${arc(notch, 0, x + notch, 0)}Z`;

  return {
    width: main,
    height: cross,
    x,
    bridges,
    body,
    stub,
    ends: [
      { x, y: notch },
      { x, y: cross - notch },
    ],
  };
}

/* Wire up one ticket. Returns a handle with a `tear()` method so the screen
 * can trigger the tear without a real drag (keyboard, or reduced motion). */
function mountTearTicket(root, options = {}) {
  if (!root) return null;

  const width = options.width || 460;
  const height = options.height || 250;
  const stubSize = options.stubSize || 110;
  const radius = options.radius || 16;
  const holes = options.holes || 10;
  const holeSize = options.holeSize || 6;
  const notch = options.notch || 3;
  const roughness = options.roughness || 0;
  const tearAngle = options.tearAngle || 30;
  const stretch = options.stretch || 30;
  const resistance = options.resistance ?? 0.45;
  const rotate = options.rotate || 4;

  const geo = buildTearGeometry(width, height, stubSize, radius, holes, holeSize, notch, roughness);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const bodyPaper = root.querySelector("[data-tear-body]");
  const stubPaper = root.querySelector("[data-tear-stub-paper]");
  const bodyEdge = root.querySelector("[data-tear-body-edge]");
  const fibreSvg = root.querySelector("[data-tear-fibres]");

  // Both halves are clipped to their own outline: the body fills the left of
  // the tear line, the stub fills the right. Without this the stub would be
  // hidden behind the body's white paper.
  if (bodyPaper) bodyPaper.style.clipPath = `path('${geo.body}')`;
  if (stubPaper) stubPaper.style.clipPath = `path('${geo.stub}')`;
  if (bodyEdge) bodyEdge.setAttribute("d", geo.body);

  // One path per bridge, two per bridge (the two lips of the tear).
  const fibres = [];
  if (fibreSvg) {
    geo.bridges.forEach((_, i) => {
      for (let k = 0; k < 2; k += 1) {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("class", "tear-fibre");
        fibreSvg.appendChild(path);
        fibres.push(path);
      }
    });
  }

  const sim = {
    raf: 0,
    last: 0,
    phase: "idle",
    id: null,
    sign: 1,
    hinge: { x: 0, y: 0 },
    hingeV: 0,
    grab: { x: 0, y: 0 },
    start: { x: 0, y: 0 },
    point: { x: 0, y: 0 },
    a0: 0,
    theta: 0,
    sx: 0,
    sy: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    pvx: 0,
    pvy: 0,
    pt: 0,
    fade: 1,
    age: 0,
    bx: 0,
    bv: 0,
    snapped: geo.bridges.map(() => false),
    snapAt: geo.bridges.map(() => 0),
    span: geo.bridges.map(() => 0),
  };

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rad = (d) => (d * Math.PI) / 180;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const f = (v) => v.toFixed(2);

  function paint() {
    const stub = root.querySelector("[data-tear-stub]");
    const body = root.querySelector("[data-tear-body]");
    if (stub) {
      stub.style.transform = `translate(${sim.sx.toFixed(2)}px, ${sim.sy.toFixed(2)}px) rotate(${((sim.theta * sim.sign * 180) / Math.PI).toFixed(3)}deg)`;
      stub.style.opacity = sim.fade.toFixed(3);
    }
    if (body) body.style.transform = `translateX(${sim.bx.toFixed(2)}px)`;

    const cos = Math.cos(sim.theta * sim.sign);
    const sin = Math.sin(sim.theta * sim.sign);

    geo.bridges.forEach((b, i) => {
      const near = fibres[i * 2];
      const far = fibres[i * 2 + 1];
      if (!near || !far) return;

      const dx = b.x - sim.hinge.x;
      const dy = b.mid - sim.hinge.y;
      // Where the bridge's far end ends up once the stub has rotated and
      // been dragged.
      const tx = sim.hinge.x + dx * cos - dy * sin + sim.sx;
      const ty = sim.hinge.y + dx * sin + dy * cos + sim.sy;
      // Where it started.
      const ox = b.x + sim.bx;
      const oy = b.mid;
      const gx = tx - ox;
      const gy = ty - oy;
      const gap = Math.hypot(gx, gy);

      const live = sim.phase !== "idle" && !reduce;

      if (!sim.snapped[i]) {
        if (!live || gap < 0.35) {
          near.style.opacity = "0";
          far.style.opacity = "0";
          return;
        }
        const k = clamp(gap / stretch, 0, 1);
        const sag = gap * 0.18;
        const w = (1.7 - 1.15 * k).toFixed(2);
        near.setAttribute("d", `M${f(ox)},${f(oy)}Q${f(ox + gx / 2)},${f(oy + gy / 2 + sag)} ${f(tx)},${f(ty)}`);
        far.setAttribute("d", `M${f(ox)},${f(oy)}Q${f(ox + gx / 2)},${f(oy + gy / 2 - sag)} ${f(tx)},${f(ty)}`);
        near.setAttribute("stroke-width", w);
        far.setAttribute("stroke-width", w);
        near.style.opacity = "1";
        far.style.opacity = "1";
        sim.span[i] = gap;
        return;
      }

      const t = (performance.now() - sim.snapAt[i]) / 1000 / 0.17;
      if (!live || t >= 1) {
        near.style.opacity = "0";
        far.style.opacity = "0";
        return;
      }
      const left = (1 - t) * (1 - t);
      const len = (sim.span[i] || stretch) * 0.5 * left;
      const ux = gap > 0.01 ? gx / gap : 1;
      const uy = gap > 0.01 ? gy / gap : 0;
      near.setAttribute("d", `M${f(ox)},${f(oy)}L${f(ox + ux * len)},${f(oy + uy * len)}`);
      far.setAttribute("d", `M${f(tx)},${f(ty)}L${f(tx - ux * len)},${f(ty - uy * len)}`);
      near.setAttribute("stroke-width", "0.9");
      far.setAttribute("stroke-width", "0.9");
      near.style.opacity = left.toFixed(2);
      far.style.opacity = left.toFixed(2);
    });
  }

  function step(now) {
    sim.raf = 0;
    const dt = clamp((now - sim.last) / 1000, 0.001, 0.034);
    sim.last = now;
    const limit = rad(tearAngle);

    if (sim.phase === "held") {
      const count = geo.bridges.length;
      let intact = 0;
      for (let i = 0; i < count; i += 1) if (!sim.snapped[i]) intact += 1;
      const hold = count ? intact / count : 0;
      // The paper fights hardest at the start, then gives way.
      const follow = 0.92 * (1 - clamp(resistance, 0, 0.95) * hold);
      // The angle the pointer has swept around the hinge…
      const a = Math.atan2(sim.point.y - sim.hinge.y, sim.point.x - sim.hinge.x);
      const swept = wrap(a - sim.a0) * sim.sign;
      // …plus how far it has travelled straight out from the hinge. A pull
      // that is purely sideways produces no sweep, but it still pulls the
      // paper apart, so the travel is folded in as an equivalent angle.
      const travelled = Math.hypot(sim.point.x - sim.start.x, sim.point.y - sim.start.y);
      const outward = (travelled / Math.max(1, stretch)) * limit;
      const want = clamp((Math.abs(swept) + outward) * follow, 0, limit + 0.1);
      sim.theta += (want - sim.theta) * (1 - Math.exp(-dt / 0.035));

      // The stub follows the pointer, keeping the offset it was grabbed
      // at, so it travels with the hand.
      const pullX = sim.point.x - sim.start.x;
      const pullY = sim.point.y - sim.start.y;
      sim.sx += (pullX - sim.sx) * (1 - Math.exp(-dt / 0.05));
      sim.sy += (pullY - sim.sy) * (1 - Math.exp(-dt / 0.05));
      const slack = Math.hypot(sim.sx, sim.sy);

      let left = 0;
      geo.bridges.forEach((b, i) => {
        if (sim.snapped[i]) return;
        const d = Math.abs(b.mid - sim.hingeV);
        if (2 * d * Math.sin(sim.theta / 2) + slack > stretch || sim.theta >= limit) {
          sim.snapped[i] = true;
          sim.snapAt[i] = now;
        } else left += 1;
      });
      if (left === 0) sim.phase = "free";
    } else if (sim.phase === "free") {
      const cos = Math.cos(sim.theta * sim.sign);
      const sin = Math.sin(sim.theta * sim.sign);
      const gx = sim.grab.x - sim.hinge.x;
      const gy = sim.grab.y - sim.hinge.y;
      const wx = sim.point.x - sim.hinge.x - (gx * cos - gy * sin);
      const wy = sim.point.y - sim.hinge.y - (gx * sin + gy * cos);
      sim.sx += (wx - sim.sx) * (1 - Math.exp(-dt / 0.045));
      sim.sy += (wy - sim.sy) * (1 - Math.exp(-dt / 0.045));
      const hang = limit * 0.55 + clamp(sim.pvx * 0.0009 * sim.sign, -0.3, 0.3);
      sim.theta += (hang - sim.theta) * (1 - Math.exp(-dt / 0.12));
    } else if (sim.phase === "drop") {
      sim.age += dt;
      sim.vy += TEAR_GRAVITY * dt;
      sim.sx += sim.vx * dt;
      sim.sy += sim.vy * dt;
      sim.theta += sim.spin * dt;
      if (sim.age > 0.16) sim.fade = clamp(1 - (sim.age - 0.16) / 0.42, 0, 1);
      if (sim.fade <= 0) {
        sim.phase = "idle";
        finish();
      }
    } else if (sim.phase === "return") {
      sim.theta += (-300 * sim.theta - 24 * (sim.thetaV || 0)) * dt;
      sim.sx += (0 - sim.sx) * (1 - Math.exp(-dt / 0.07));
      sim.sy += (0 - sim.sy) * (1 - Math.exp(-dt / 0.07));
      if (Math.abs(sim.theta) < 0.0008 && Math.hypot(sim.sx, sim.sy) < 0.05) {
        sim.theta = 0;
        sim.sx = 0;
        sim.sy = 0;
        sim.snapped = geo.bridges.map(() => false);
        sim.snapAt = geo.bridges.map(() => 0);
        sim.span = geo.bridges.map(() => 0);
        sim.phase = "idle";
      }
    }

    sim.bv += (-520 * sim.bx - 30 * sim.bv) * dt;
    sim.bx += sim.bv * dt;

    paint();

    const moving = Math.abs(sim.bx) > 0.02 || Math.abs(sim.bv) > 0.5;
    if (sim.phase !== "idle" || moving) sim.raf = requestAnimationFrame(step);
    else {
      sim.bx = 0;
      sim.bv = 0;
      paint();
    }
  }

  function run() {
    if (sim.raf) {
        return;
    }
    sim.last = performance.now();
    sim.raf = requestAnimationFrame(step);
  }

  function reset() {
    cancelAnimationFrame(sim.raf);
    sim.raf = 0;
    sim.phase = "idle";
    sim.theta = 0;
    sim.sx = 0;
    sim.sy = 0;
    sim.fade = 1;
    sim.age = 0;
    sim.bx = 0;
    sim.bv = 0;
    sim.snapped = geo.bridges.map(() => false);
    sim.snapAt = geo.bridges.map(() => 0);
    sim.span = geo.bridges.map(() => 0);
    const stub = root.querySelector("[data-tear-stub]");
    if (stub) stub.style.visibility = "";
    paint();
  }

  function finish() {
    const stub = root.querySelector("[data-tear-stub]");
    if (stub) stub.style.visibility = "hidden";
    root.dataset.torn = "";
    options.onTear?.();
  }

  function localPoint(event) {
    const rect = root.getBoundingClientRect();
    const k = rect.width / width || 1;
    return { x: (event.clientX - rect.left) / k, y: (event.clientY - rect.top) / k };
  }

  function onDown(event) {
    if (event.button !== 0 || sim.id !== null || sim.phase === "drop") return;
    if (root.dataset.torn) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
    if (sim.phase === "return") reset();

    const p = localPoint(event);
    sim.id = event.pointerId;
    sim.start = p;
    sim.point = p;
    sim.pt = performance.now();
    sim.pvx = 0;
    sim.pvy = 0;

    if (sim.theta < 0.01) {
      // The hinge is the far end of the tear line from where the pointer grabbed.
      const far = p.y < geo.height / 2;
      const end = geo.ends[far ? 1 : 0];
      sim.sign = far ? 1 : -1;
      sim.hinge = { x: end.x, y: end.y };
      sim.hingeV = far ? geo.height - notch : notch;
      const stub = root.querySelector("[data-tear-stub]");
      if (stub) stub.style.transformOrigin = `${sim.hinge.x}px ${sim.hinge.y}px`;
    }

    const cos = Math.cos(-sim.theta * sim.sign);
    const sin = Math.sin(-sim.theta * sim.sign);
    const ux = p.x - sim.sx - sim.hinge.x;
    const uy = p.y - sim.sy - sim.hinge.y;
    sim.grab = { x: sim.hinge.x + ux * cos - uy * sin, y: sim.hinge.y + ux * sin + uy * cos };
    sim.a0 = Math.atan2(sim.grab.y - sim.hinge.y, sim.grab.x - sim.hinge.x);
    sim.phase = "held";
    root.dataset.grabbing = "";
    if (!reduce) run();
  }

  function onMove(event) {
    if (sim.id !== event.pointerId) return;
    const p = localPoint(event);
    const now = performance.now();
    const dt = Math.max(0.004, (now - sim.pt) / 1000);
    sim.pvx += ((p.x - sim.point.x) / dt - sim.pvx) * 0.35;
    sim.pvy += ((p.y - sim.point.y) / dt - sim.pvy) * 0.35;
    sim.pt = now;
    sim.point = p;
  }

  function onUp(event) {
    if (sim.id !== event.pointerId) return;
    sim.id = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {}
    delete root.dataset.grabbing;

    if (reduce) {
      if (event.type === "pointerup" && Math.hypot(sim.point.x - sim.start.x, sim.point.y - sim.start.y) > 28) {
        tearNow();
      } else reset();
      return;
    }

    if (sim.phase === "free" && event.type !== "pointerup") {
      sim.phase = "return";
    } else if (sim.phase === "free") {
      const still = performance.now() - sim.pt > 80;
      sim.vx = still ? 0 : clamp(sim.pvx, -1600, 1600);
      sim.vy = still ? 0 : clamp(sim.pvy, -1600, 1200);
      sim.spin = clamp(sim.vx * 0.004, -6, 6) + 1.2 * sim.sign;
      sim.age = 0;
      sim.phase = "drop";
    } else if (sim.phase === "held") {
      sim.phase = "return";
    }
    run();
  }

  function tearNow() {
    cancelAnimationFrame(sim.raf);
    sim.raf = 0;
    sim.phase = "idle";
    finish();
  }

  function onKey(event) {
    if (event.key === "Escape" && sim.id !== null) {
      event.preventDefault();
      sim.id = null;
      delete root.dataset.grabbing;
      if (reduce) reset();
      else {
        sim.phase = "return";
        run();
      }
      return;
    }
    if (root.dataset.torn || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    if (!event.repeat) tearNow();
  }

  const stub = root.querySelector("[data-tear-stub]");
  if (stub) {
    stub.addEventListener("pointerdown", onDown);
    stub.addEventListener("pointermove", onMove);
    stub.addEventListener("pointerup", onUp);
    stub.addEventListener("pointercancel", onUp);
    stub.addEventListener("lostpointercapture", onUp);
    stub.addEventListener("keydown", onKey);
    stub.addEventListener("dragstart", (e) => e.preventDefault());
  }

  root.style.setProperty("--tear-rotate", `${rotate}deg`);

  return {
    tear: tearNow,
    reset,
    geometry: geo,
    // Exposed for testing: the live simulation state.
    state: () => ({
      phase: sim.phase,
      theta: sim.theta,
      sx: sim.sx,
      sy: sim.sy,
      id: sim.id,
      sign: sim.sign,
      snapped: sim.snapped.filter(Boolean).length,
      bridges: geo.bridges.length,
      reduce,
    }),
  };
}
