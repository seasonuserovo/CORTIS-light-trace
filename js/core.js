/* -------------------------------------------------------------------------- */
/* Core: state, routing, rendering                                           */
/*                                                                            */
/* The journal keeps all of its state in one object, mirrored to localStorage */
/* and to the URL hash so the browser Back button walks the screens.         */
/* -------------------------------------------------------------------------- */

const app = document.querySelector("#app");
const toastEl = document.querySelector("#toast");
const modalRoot = document.querySelector("#modal-root");

/* Last-resort fallback: never leave the visitor on a blank page. */
function showRecoveryScreen() {
  if (document.querySelector("#app .screen")) return;
  app.innerHTML = `
    <main class="screen" style="display:grid;place-items:center;min-height:100svh;padding:24px;text-align:center">
      <div>
        <p style="font-weight:800">手账暂时翻不开了。</p>
        <p style="margin-top:10px;font-size:.85rem;line-height:1.7">
          可以先刷新页面再试一次；如果一直这样，
          <button id="recovery-reset" type="button" style="text-decoration:underline;font-weight:700">清除进度重新开始</button>。
        </p>
      </div>
    </main>
  `;
  document.querySelector("#recovery-reset")?.addEventListener("click", () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage may be unavailable; a plain reload is still worth a try.
    }
    window.location.reload();
  });
}
window.addEventListener("error", showRecoveryScreen);

let state = loadState();
let ambientAudio = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return createInitialState();
    return {
      ...DEFAULT_STATE,
      ...saved,
      members: Array.isArray(saved.members)
        ? saved.members.filter((id) => MEMBERS.some((member) => member.id === id))
        : [],
      visited: Array.isArray(saved.visited)
        ? saved.visited.filter((id) => PLACES.some((place) => place.id === id))
        : [],
      deskPositions:
        saved.deskPositions && typeof saved.deskPositions === "object"
          ? saved.deskPositions
          : {},
    };
  } catch {
    return createInitialState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The experience still works if storage is unavailable.
  }
}

/* -------------------------------------------------------------------------- */
/* Selectors                                                                 */
/* -------------------------------------------------------------------------- */

function memberById(id) {
  return MEMBERS.find((member) => member.id === id);
}

function placeById(id) {
  return PLACES.find((place) => place.id === id);
}

function selectedMembers() {
  return state.members.map(memberById).filter(Boolean);
}

function primaryPhoto() {
  if (state.members.length === 5) return "assets/group/group-2.webp";
  if (state.members.length > 1) return selectedMembers()[1]?.photo || selectedMembers()[0]?.photo;
  return selectedMembers()[0]?.photo || "assets/group/group-2.webp";
}

function coverById(id) {
  return COVERS.find((cover) => cover.id === id) || COVERS[0];
}

function dayPlaces(day) {
  return PLACES.filter((place) => place.day === day);
}

function dayVisited(day) {
  return dayPlaces(day).every((place) => state.visited.includes(place.id));
}

function hasDay2Choice() {
  return state.day2Choice === "stillnice" || state.day2Choice === "kspo";
}

/* -------------------------------------------------------------------------- */
/* Routing                                                                    */
/* -------------------------------------------------------------------------- */

let screenTransitionTimer = null;

/* Screens that may be restored straight from the URL. */
const ROUTABLE_SCREENS = new Set([
  "desk",
  "cover",
  "members",
  "identity",
  "lockscreen",
  "departure",
  "map",
  "place",
  "oakberry",
  "choice",
  "concertGate",
  "concert",
  "moment",
  "journal",
  "return",
  "ending",
]);

function screenFromHash() {
  const hash = window.location.hash.replace(/^#/, "");
  return ROUTABLE_SCREENS.has(hash) ? hash : null;
}

function pushScreenHash(screen) {
  const hash = `#${screen}`;
  if (window.location.hash === hash) return;
  try {
    window.history.pushState({ screen }, "", hash);
  } catch {
    // `file://` in some browsers refuses pushState. Setting the hash
    // directly still records a history entry, so Back keeps working.
    window.location.hash = hash;
  }
}

/* Keep the URL in step with the screen without adding a history entry. */
function replaceScreenHash(screen) {
  const hash = `#${screen}`;
  if (window.location.hash === hash) return;
  try {
    window.history.replaceState({ screen }, "", hash);
  } catch {
    // Non-fatal: the app works fine without URL syncing.
  }
}

function go(screen, options = {}) {
  state.screen = screen;
  saveState();
  window.clearTimeout(screenTransitionTimer);

  if (options.updateHistory !== false) {
    pushScreenHash(screen);
  }

  const commit = () => {
    render({ focus: true });
    // `behavior: "instant"` is not supported everywhere; "auto" is the
    // standard value and jumps to the top just as reliably.
    window.scrollTo({ top: 0, behavior: "auto" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  const current = app.querySelector(".screen");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!current || reduceMotion) {
    commit();
    return;
  }

  // Let the outgoing screen breathe out before the new one fades in.
  current.classList.add("is-leaving");
  screenTransitionTimer = window.setTimeout(commit, 160);
}

/* Browser back / forward moves between screens instead of leaving the site. */
function restoreScreenFromHistory() {
  const screen = screenFromHash();
  if (!screen || screen === state.screen) return;
  go(screen, { updateHistory: false });
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

/* Images that belong to the opening desk are preloaded in index.html, so the
   browser has them before the first paint. They must not be lazy — that
   would make the browser wait for the layout before starting the fetch. */
const EAGER_IMAGES = new Set([
  "assets/passport/passport-illustrated.webp",
  "assets/products/cortis-ball-green.png",
  "assets/covers/cobalt.webp",
  "assets/logos/mark-cream.png",
  "assets/logos/mark-black.png",
  "assets/logos/mark-mint.png",
]);

/* Every other image is deferred. The site scrolls vertically (each screen is
   min-height:100svh), so a picture well below the fold costs nothing until
   the reader actually reaches it. decoding="async" keeps image decoding off
   the main thread either way. */
function applyImageLoading(root) {
  root.querySelectorAll("img").forEach((image) => {
    if (EAGER_IMAGES.has(image.getAttribute("src"))) return;
    image.setAttribute("loading", "lazy");
    image.setAttribute("decoding", "async");
  });
}

function render(options = {}) {
  const screens = {
    desk: renderDesk,
    cover: renderCover,
    members: renderMembers,
    identity: renderIdentity,
    lockscreen: renderLockscreen,
    departure: renderDeparture,
    map: renderMap,
    place: renderPlace,
    oakberry: renderOakberry,
    choice: renderChoice,
    concertGate: renderConcertGate,
    concert: renderConcert,
    moment: renderMoment,
    journal: renderJournal,
    return: renderReturn,
    ending: renderEnding,
  };

  const renderer = screens[state.screen] || renderDesk;
  document.body.dataset.screen = state.screen;
  app.innerHTML = renderer();
  modalRoot.innerHTML = "";
  applyImageLoading(app);

  const screenEl = app.querySelector(".screen");
  if (options.animate === false && screenEl) {
    // In-screen state changes (picking a member, a meal, a layer…) should not
    // replay the page entrance animation.
    screenEl.classList.add("no-anim");
  }
  if (options.focus && screenEl) {
    const target = screenEl.querySelector("h1") || screenEl;
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  window.requestAnimationFrame(() => {
    screenEl?.classList.add("is-ready");
  });

  bindCommonActions();

  const binders = {
    desk: bindDesk,
    cover: bindCover,
    members: bindMembers,
    identity: bindIdentity,
    lockscreen: bindLockscreen,
    departure: bindDeparture,
    map: bindMap,
    place: bindPlace,
    oakberry: bindOakberry,
    choice: bindChoice,
    concertGate: bindConcertGate,
    concert: bindConcert,
    moment: bindMoment,
    journal: bindJournal,
    return: bindReturn,
    ending: bindEnding,
  };

  binders[state.screen]?.();
  bindMotionLayer();
}

function bindCommonActions() {
  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => go(button.dataset.go));
  });

  document.querySelectorAll("[data-action='reset']").forEach((button) => {
    button.addEventListener("click", () => {
      openModal({
        kicker: "START AGAIN",
        title: "要重新翻开这本手账吗？",
        body: "当前选择、路线和收藏都会被清空。",
        confirm: "重新开始",
        onConfirm: () => {
          state = createInitialState();
          saveState();
          closeModal();
          go("desk");
        },
      });
    });
  });
}

/* -------------------------------------------------------------------------- */
/* Motion layer                                                               */
/* -------------------------------------------------------------------------- */

function bindMotionLayer() {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const magneticTargets = document.querySelectorAll(
    ".member-card, .choice-panel, .acai-bowl-card, .patch-option, .slogan-option, .final-item",
  );

  magneticTargets.forEach((element) => {
    let frame = 0;
    let nextX = 0;
    let nextY = 0;
    const strength = element.classList.contains("final-item") ? 15 : 9;

    const applyMagnet = () => {
      frame = 0;
      element.style.setProperty("--magnet-x", `${nextX}px`);
      element.style.setProperty("--magnet-y", `${nextY}px`);
      element.style.setProperty("--magnet-rx", `${Math.max(-4, Math.min(4, -nextY / 4))}deg`);
      element.style.setProperty("--magnet-ry", `${Math.max(-5, Math.min(5, nextX / 4))}deg`);
    };

    element.addEventListener("pointermove", (event) => {
      if (!finePointer || reduceMotion || element.classList.contains("is-dragging")) return;
      const rect = element.getBoundingClientRect();
      nextX = (event.clientX - rect.left - rect.width / 2) / strength;
      nextY = (event.clientY - rect.top - rect.height / 2) / strength;
      nextX = Math.max(-10, Math.min(10, nextX));
      nextY = Math.max(-10, Math.min(10, nextY));
      if (!frame) frame = requestAnimationFrame(applyMagnet);
    });

    const resetMagnet = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      element.style.setProperty("--magnet-x", "0px");
      element.style.setProperty("--magnet-y", "0px");
      element.style.setProperty("--magnet-rx", "0deg");
      element.style.setProperty("--magnet-ry", "0deg");
    };

    element.addEventListener("pointerleave", resetMagnet);
    element.addEventListener("pointercancel", resetMagnet);

    element.addEventListener("pointerdown", () => {
      element.classList.add("is-pressing");
    });
    element.addEventListener("pointerup", () => {
      element.classList.remove("is-pressing");
      resetMagnet();
    });
    element.addEventListener("pointercancel", () => {
      element.classList.remove("is-pressing");
    });
  });

  document.querySelectorAll(".member-card, .selected-polaroid, #gift-envelope").forEach((element) => {
    element.addEventListener("pointerdown", () => element.classList.add("is-peeling"));
    element.addEventListener("pointerup", () => element.classList.remove("is-peeling"));
    element.addEventListener("pointercancel", () => element.classList.remove("is-peeling"));
    element.addEventListener("pointerleave", () => element.classList.remove("is-peeling"));
  });

  const holoCard = document.querySelector(".acai-card-reveal");
  holoCard?.addEventListener("pointermove", (event) => {
    const rect = holoCard.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    holoCard.style.setProperty("--holo-x", `${x}%`);
    holoCard.style.setProperty("--holo-y", `${y}%`);
    holoCard.style.setProperty("--holo-rx", `${(50 - y) / 5}deg`);
    holoCard.style.setProperty("--holo-ry", `${(x - 50) / 5}deg`);
  });
  holoCard?.addEventListener("pointerleave", () => {
    holoCard.style.setProperty("--holo-x", "50%");
    holoCard.style.setProperty("--holo-y", "50%");
    holoCard.style.setProperty("--holo-rx", "0deg");
    holoCard.style.setProperty("--holo-ry", "0deg");
  });
}
