/* -------------------------------------------------------------------------- */
/* Shared UI helpers                                                          */
/*                                                                            */
/* Small building blocks every screen leans on: markup fragments, escaping,   */
/* the toast, and the modal dialog.                                          */
/* -------------------------------------------------------------------------- */

function brandMark(extraClass = "") {
  return `
    <span class="brand-lockup ${extraClass}">
      <img src="assets/logos/mark-black.png" alt="" />
      <span>LIGHT TRACE</span>
    </span>
  `;
}

/* -------------------------------------------------------------------------- */
/* Floating windows                                                          */
/*                                                                            */
/* The site's organising idea: every screen is a desk seen from above, with   */
/* app windows lying on it. A window is a title bar plus a body — the bar      */
/* carries a small icon, a caption and three dots, exactly like the reference */
/* drift of floating panels.                                                  */
/* -------------------------------------------------------------------------- */

const CHROME_TONES = ["", "--rose", "--butter", "--mint", "--slate"];

/* Deterministic tone per screen, so a screen always opens with the same
   chrome colour and the palette stays predictable across the whole journey. */
function chromeTone(seed = "") {
  let sum = 0;
  for (let i = 0; i < seed.length; i++) sum += seed.charCodeAt(i);
  return CHROME_TONES[sum % CHROME_TONES.length];
}

function windowCard({ title, tone, body, className = "", iconName = "" }) {
  return `
    <section class="window-card ${className}">
      <header class="window-chrome window-chrome${tone ? " " + tone : ""}">
        <i></i><i></i><i></i>
        ${iconName ? icon(iconName) : ""}
        <span>${title}</span>
      </header>
      <div class="window-body">${body}</div>
    </section>
  `;
}

/* The ground a screen stands on: the warm canvas plus a heading that names
   where the reader is. */
function deskGround({ kicker, title, lede = "", children, className = "" }) {
  return `
    <div class="desk-ground ${className}">
      <header class="desk-ground-head">
        ${kicker ? `<span class="desk-ground-kicker">${kicker}</span>` : ""}
        <h1 class="desk-ground-title">${title}</h1>
        ${lede ? `<p class="desk-ground-lede">${lede}</p>` : ""}
      </header>
      ${children}
    </div>
  `;
}

function icon(name) {
  const labels = {
    back: "←",
    arrow: "→",
    close: "×",
    check: "✓",
    camera: "◉",
    journal: "▤",
    map: "⌖",
    rotate: "↻",
    sound: "◒",
    plane: "✈",
    passport: "▣",
    wallet: "▤",
    signal: "⌁",
  };
  return `<span class="icon icon-${name}" aria-hidden="true">${labels[name] || "·"}</span>`;
}

function memberAvatarStack() {
  return `
    <span class="avatar-stack" aria-label="已选成员">
      ${selectedMembers()
        .map(
          (member) =>
            `<img src="${member.photo}" alt="${member.name}" style="--avatar-color:${member.color}" />`,
        )
        .join("")}
    </span>
  `;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* -------------------------------------------------------------------------- */
/* Toast                                                                      */
/* -------------------------------------------------------------------------- */

let toastTimer = null;

function showToast(message, duration = 2200) {
  clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), duration);
}

/* -------------------------------------------------------------------------- */
/* Modal                                                                      */
/* -------------------------------------------------------------------------- */

function openModal({ kicker, title, body, confirm, onConfirm }) {
  modalTrigger = document.activeElement;
  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button class="modal-close" type="button" aria-label="关闭">${icon("close")}</button>
        <span class="eyebrow">${kicker}</span>
        <h2 id="modal-title">${title}</h2>
        <p>${body}</p>
        <div class="modal-actions">
          <button class="secondary-button" type="button" data-modal-cancel>先不</button>
          <button class="primary-button" type="button" data-modal-confirm>${confirm}</button>
        </div>
      </section>
    </div>
  `;
  document.body.classList.add("has-modal");
  document.querySelector(".modal-close")?.addEventListener("click", closeModal);
  document.querySelector("[data-modal-cancel]")?.addEventListener("click", closeModal);
  document.querySelector("[data-modal-confirm]")?.addEventListener("click", onConfirm);
  document.querySelector(".modal-backdrop")?.addEventListener("click", (event) => {
    if (event.target.classList.contains("modal-backdrop")) closeModal();
  });
  document.addEventListener("keydown", onModalKeydown);
  document.querySelector("[data-modal-confirm]")?.focus();
}

let modalTrigger = null;

/* Keep Tab focus inside the dialog while it is open. */
function onModalKeydown(event) {
  if (event.key === "Escape") {
    closeModal();
    return;
  }
  if (event.key !== "Tab") return;

  const dialog = modalRoot.querySelector(".modal-card");
  if (!dialog) return;
  // Deliberately not filtering on offsetParent: it is null for fixed-position
  // elements and in environments without layout, which would empty the list.
  const focusable = [
    ...dialog.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"),
  ].filter((element) => !element.disabled && element.getAttribute("aria-hidden") !== "true");
  if (!focusable.length) {
    event.preventDefault();
    dialog.focus({ preventScroll: true });
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;

  if (event.shiftKey && (active === first || !dialog.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

function closeModal() {
  modalRoot.innerHTML = "";
  document.body.classList.remove("has-modal");
  document.removeEventListener("keydown", onModalKeydown);
  if (modalTrigger?.isConnected) modalTrigger.focus({ preventScroll: true });
  modalTrigger = null;
}
