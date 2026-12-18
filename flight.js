/* -------------------------------------------------------------------------- */
/* The flight                                                                 */
/*                                                                            */
/* The departure screen ended on a slide: a sky, a title, a decorative      */
/* plane on a dashed line and an "arrival" button that needed a click.        */
/*                                                                            */
/* It is now something you fly. A dashed path runs from HOME up to SEOUL with */
/* a pin at each end; you drag the plane along that path, and when it is at  */
/* the top, Seoul opens. The path is drawn as an SVG so the plane can be      */
/* positioned by distance along it rather than by guessing at coordinates.    */
/* -------------------------------------------------------------------------- */

/* The path, in the viewBox of the SVG below. It curves like a flight path:
 * out from home, sweeping right, then up into Seoul. */
const FLIGHT_PATH =
  "M 40 330 C 130 330, 150 250, 120 205 C 80 145, 150 95, 250 78 C 320 65, 350 40, 392 26";

/* The two ends of the path, in the same coordinates. */
const FLIGHT_HOME = { x: 40, y: 330 };
const FLIGHT_SEOUL = { x: 392, y: 26 };

/* How far along the path the plane has to get before Seoul opens. */
const FLIGHT_ARRIVE_AT = 0.94;

/* The plane starts a little way along the path, so the HOME pin is visible
   behind it instead of hidden underneath. */
const FLIGHT_START_AT = 0.06;

/* Sample the path at a given distance along it (0 = home, 1 = Seoul).
 * The path is drawn with cubic segments, so each segment is sampled and
 * concatenated into one polyline, which is then walked by length. */
function buildFlightSamples(pathData, count = 260) {
  // Parse the path into its commands. Only M and C are used.
  const numbers = pathData.match(/-?\d*\.?\d+/g).map(Number);
  const points = [];
  let cursor = { x: numbers[0], y: numbers[1] };
  points.push(cursor);

  let i = 2;
  while (i + 5 < numbers.length) {
    const c1 = { x: numbers[i], y: numbers[i + 1] };
    const c2 = { x: numbers[i + 2], y: numbers[i + 3] };
    const end = { x: numbers[i + 4], y: numbers[i + 5] };
    const steps = Math.max(8, Math.round(count / 6));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      const x =
        mt * mt * mt * cursor.x +
        3 * mt * mt * t * c1.x +
        3 * mt * t * t * c2.x +
        t * t * t * end.x;
      const y =
        mt * mt * mt * cursor.y +
        3 * mt * mt * t * c1.y +
        3 * mt * t * t * c2.y +
        t * t * t * end.y;
      points.push({ x, y });
    }
    cursor = end;
    i += 6;
  }

  // The length of each segment, so a distance can be turned into a point.
  const lengths = [0];
  let total = 0;
  for (let s = 1; s < points.length; s++) {
    total += Math.hypot(points[s].x - points[s - 1].x, points[s].y - points[s - 1].y);
    lengths.push(total);
  }
  return { points, lengths, total };
}

const FLIGHT_SAMPLES = buildFlightSamples(FLIGHT_PATH);

/* The point and the direction at a given fraction along the path. */
function flightPointAt(fraction) {
  const { points, lengths, total } = FLIGHT_SAMPLES;
  const target = Math.max(0, Math.min(1, fraction)) * total;

  let index = 1;
  while (index < lengths.length - 1 && lengths[index] < target) index++;

  const from = points[index - 1];
  const to = points[index];
  const span = lengths[index] - lengths[index - 1] || 1;
  const t = (target - lengths[index - 1]) / span;

  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    angle: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI,
  };
}

/* The fraction along the path nearest a point in the SVG's coordinates.
 * Used to work out where the pointer grabbed the plane. */
function flightFractionNear(x, y) {
  const { points, lengths, total } = FLIGHT_SAMPLES;
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < points.length; i++) {
    const d = Math.hypot(points[i].x - x, points[i].y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = lengths[i] / total;
    }
  }
  return best;
}

/* Turn a point on the path into a page position, so the plane can follow the
 * pointer even when the pointer is off the line. */
function flightPlaneMarkup() {
  return `
    <div class="flight-path" id="flight-path">
      <svg class="flight-path__svg" viewBox="0 0 432 356" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <path class="flight-path__line" d="${FLIGHT_PATH}" />
        <path class="flight-path__travelled" id="flight-travelled" d="${FLIGHT_PATH}" />
      </svg>

      <span class="flight-pin flight-pin--home">
        <img src="assets/travel/travel-map-pin-red.webp" alt="" aria-hidden="true" />
        <span>HOME</span>
      </span>

      <span class="flight-pin flight-pin--seoul">
        <img src="assets/travel/travel-map-pin.webp" alt="" aria-hidden="true" />
        <span>SEOUL · ICN</span>
      </span>

      <button
        class="flight-plane"
        id="flight-plane"
        type="button"
        aria-label="拖动飞机飞往首尔"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="0"
      >
        <img src="assets/travel/travel-plane-blue.webp" alt="" aria-hidden="true" />
      </button>

      <span class="flight-status" id="flight-status">拖动飞机，沿航线飞往首尔</span>
    </div>
  `;
}

/* Wire the drag. The plane follows the pointer along the path; when it
 * reaches the end, Seoul opens. */
function mountFlight(root, options = {}) {
  if (!root) return null;

  const plane = root.querySelector("#flight-plane");
  const travelled = root.querySelector("#flight-travelled");
  const status = root.querySelector("#flight-status");
  const arrive = options.arriveButton;
  if (!plane) return null;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let fraction = FLIGHT_START_AT;
  let dragging = false;
  let raf = 0;

  const place = () => {
    const point = flightPointAt(fraction);
    // The SVG scales to fit; the plane is positioned in the same box.
    plane.style.left = `${(point.x / 432) * 100}%`;
    plane.style.top = `${(point.y / 356) * 100}%`;
    plane.style.setProperty("--plane-angle", `${point.angle}deg`);
    plane.setAttribute("aria-valuenow", String(Math.round(fraction * 100)));

    if (travelled) {
      // The travelled line is the path up to the plane.
      const { points } = FLIGHT_SAMPLES;
      const cut = Math.round(fraction * (points.length - 1));
      if (cut > 0 && cut < points.length - 1) {
        const d =
          `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}` +
          points
            .slice(1, cut + 1)
            .map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join("");
        travelled.setAttribute("d", d);
      } else {
        travelled.setAttribute("d", "");
      }
    }

    const arrived = fraction >= FLIGHT_ARRIVE_AT;
    root.classList.toggle("is-arrived", arrived);
    if (status) {
      status.textContent = arrived
        ? "已抵达首尔 · INCHEON"
        : fraction > FLIGHT_START_AT + 0.02
          ? `航线进度 ${Math.round(fraction * 100)}%`
          : "拖动飞机，沿航线飞往首尔";
    }
    if (arrive) {
      arrive.disabled = !arrived;
      arrive.classList.toggle("is-ready", arrived);
    }
    options.onProgress?.(fraction, arrived);
  };

  /* Where on the path did the pointer grab the plane? */
  const localPoint = (event) => {
    const rect = root.getBoundingClientRect();
    // The SVG uses preserveAspectRatio="xMidYMid meet", so its viewBox may be
    // letterboxed inside the element. The scale and offset are worked out from
    // the rendered size.
    const boxW = 432;
    const boxH = 356;
    const scale = Math.min(rect.width / boxW, rect.height / boxH);
    const offsetX = (rect.width - boxW * scale) / 2;
    const offsetY = (rect.height - boxH * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  };

  const onDown = (event) => {
    dragging = true;
    plane.setPointerCapture?.(event.pointerId);
    root.classList.add("is-dragging");
    event.preventDefault();
    move(event);
  };

  const move = (event) => {
    if (!dragging) return;
    const point = localPoint(event);
    // The plane follows the pointer, but it is measured along the path so it
    // never leaves the dashed line.
    fraction = flightFractionNear(point.x, point.y);
    place();
  };

  const onUp = (event) => {
    if (!dragging) return;
    dragging = false;
    try {
      if (plane.hasPointerCapture?.(event.pointerId)) plane.releasePointerCapture(event.pointerId);
    } catch {}
    root.classList.remove("is-dragging");

    if (fraction >= FLIGHT_ARRIVE_AT) {
      fraction = 1;
    } else if (fraction > FLIGHT_START_AT + 0.02) {
      // Part of the way: settle back to where it was released, along the path.
      fraction = Math.round(fraction * 100) / 100;
    } else {
      fraction = FLIGHT_START_AT;
    }
    place();
  };

  plane.addEventListener("pointerdown", onDown);
  plane.addEventListener("pointermove", move);
  plane.addEventListener("pointerup", onUp);
  plane.addEventListener("pointercancel", onUp);

  // Keyboard: the arrow keys fly it.
  plane.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 0.2 : 0.05;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      fraction = Math.min(1, fraction + step);
      place();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      fraction = Math.max(0, fraction - step);
      place();
    } else if (event.key === "Home") {
      event.preventDefault();
      fraction = 0;
      place();
    }
  });

  place();

  return {
    get fraction() {
      return fraction;
    },
    set(value) {
      fraction = Math.max(0, Math.min(1, value));
      place();
    },
    destroy() {
      cancelAnimationFrame(raf);
      plane.removeEventListener("pointerdown", onDown);
      plane.removeEventListener("pointermove", move);
      plane.removeEventListener("pointerup", onUp);
      plane.removeEventListener("pointercancel", onUp);
    },
  };
}
