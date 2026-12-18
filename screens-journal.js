/* -------------------------------------------------------------------------- */
/* Screens Journal                                                           */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Journal                                                                    */
/* -------------------------------------------------------------------------- */

function renderJournal() {
  const day = Number(state.journalDay) || 1;
  const places = dayPlaces(day);
  const momentImage = STAGE_FRAMES[state.momentFrame] || STAGE_FRAMES[0];
  const memberPhoto = state.members.length === 5 ? "assets/group/group-2.webp" : selectedMembers()[0]?.photo;
  return `
    <main class="screen journal-screen">
      <header class="journal-head">
        <button class="icon-button" data-go="map" aria-label="返回路线">${icon("back")}</button>
        ${brandMark()}
        <div class="journal-tabs" role="tablist" aria-label="手账日期">
          <button type="button" data-journal-day="1" class="${day === 1 ? "is-active" : ""}">DAY 1</button>
          <button type="button" data-journal-day="2" class="${day === 2 ? "is-active" : ""}" ${state.concertDone ? "" : "disabled"}>DAY 2</button>
        </div>
      </header>

      <section class="open-journal" style="--spine:${coverById(state.cover).color}">
        <div class="journal-left-page window-card" data-chrome="JOURNAL · 手账">
          <span class="journal-page-date">${day === 1 ? "09" : "10"} / 04 / 2027 · SEOUL</span>
          <h1>${day === 1 ? "跟着光，走龙山。" : "从一杯 ACAI，到一整片灯海。"}</h1>
          <p class="journal-handwriting">
            ${day === 1 ? "今天走得很慢。每到一个地方，就盖一个章。首尔像一张被摊开的地图，终于有了自己的折痕。" : "白天在明洞和江南，晚上把所有声音都交给 KSPO。灯亮起来的时候，突然觉得这趟路真的走到了。"}
          </p>
          <div class="journal-route">
            ${places
              .map(
                (place, index) => `
                  <div class="journal-stop ${state.visited.includes(place.id) ? "is-stamped" : ""}">
                    <span class="stop-dot">${index + 1}</span>
                    <div>
                      <small>${place.type.split(" · ")[1]}</small>
                      <strong>${place.name}</strong>
                      <em>${place.ko}</em>
                    </div>
                    <b>${state.visited.includes(place.id) ? icon("check") : ""}</b>
                  </div>
                `,
              )
              .join("")}
          </div>
          <div class="journal-stamp-large">
            <img src="assets/logos/mark-black.png" alt="" />
            <span>${state.nickname ? escapeHtml(state.nickname) : "MY"}<br />SEOUL<br />TRACE</span>
          </div>
          <span class="page-number">01</span>
        </div>

        <div class="journal-right-page window-card" data-chrome="ROUTE · 走过的路">
          <div class="journal-photo-grid">
            ${
              memberPhoto
                ? `
                  <figure class="journal-polaroid journal-polaroid--member">
                    <img src="${memberPhoto}" alt="${state.members.length === 5 ? "CORTIS" : selectedMembers()[0]?.name}" />
                    <figcaption>${state.members.length === 5 ? "CORTIS / 05" : selectedMembers()[0]?.name || "TRACE"}</figcaption>
                  </figure>
                `
                : ""
            }
            ${
              day === 2
                ? `
                  <figure class="journal-polaroid journal-polaroid--stage">
                    <img src="${momentImage}" alt="演唱会记忆" />
                    <figcaption>KSPO DOME · ${state.momentSet ? "ENCORE" : "STAGE"}</figcaption>
                  </figure>
                `
                : `
                  <figure class="journal-polaroid journal-polaroid--street">
                    <div class="street-drawing">
                      <span>대성식당</span><i></i><b></b>
                    </div>
                    <figcaption>JONGNO · LUNCH</figcaption>
                  </figure>
                `
            }
            <figure class="journal-polaroid journal-polaroid--sunset">
              <div class="mini-sunset"><span></span><i></i></div>
              <figcaption>${day === 1 ? "ICHON HANGANG" : "SEOUL / 18:30"}</figcaption>
            </figure>
          </div>

          <div class="journal-ticket-strip">
            <span><small>ADMIT ONE</small><strong>CORTIS · LIGHT TRACE</strong></span>
            <i></i>
            <b>18:30</b>
          </div>

          <div class="journal-note-block">
            <span>${day === 1 ? "TODAY'S NOTE" : "AFTER THE SHOW"}</span>
            <p>${day === 1 ? "原来所谓“同款”，不是复制某一天。是走进同一座城市以后，把自己的故事也留在里面。" : "散场以后，灯还留在眼睛里。回程的地铁很安静，手账里却像还有一整片场馆在发光。"}</p>
          </div>

          <div class="journal-sticker-set">
            <span>S</span><span>TRACE</span><span>04.10</span>
          </div>
          <span class="page-number">02</span>
        </div>
      </section>

      <div class="journal-actions">
        <span>${day === 1 ? "DAY 1 / 09 APR" : "DAY 2 / 10 APR"}</span>
        <button class="primary-button" id="journal-next" type="button">
          ${day === 1 ? "结束 DAY 1" : state.concertDone ? "去机场" : "继续旅程"} ${icon("arrow")}
        </button>
      </div>
    </main>
  `;
}

function bindJournal() {
  document.querySelectorAll("[data-journal-day]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      const nextDay = Number(button.dataset.journalDay);
      if (nextDay === Number(state.journalDay)) return;
      const spread = document.querySelector(".open-journal");
      spread?.classList.add(nextDay > Number(state.journalDay) ? "is-turn-forward" : "is-turn-back");
      window.setTimeout(() => {
        state.journalDay = nextDay;
        saveState();
        render();
      }, 220);
    });
  });

  document.querySelector("#journal-next")?.addEventListener("click", () => {
    const day = Number(state.journalDay) || 1;
    if (day === 1) {
      state.routeDay = 2;
      state.journalDay = 2;
      saveState();
      go("map");
      showToast("DAY 2：明洞、江南和 KSPO DOME。");
      return;
    }
    if (state.concertDone) {
      go("return");
      return;
    }
    go("map");
  });
}

/* -------------------------------------------------------------------------- */
/* Home + final desk                                                          */
/* -------------------------------------------------------------------------- */

function renderReturn() {
  return `
    <main class="screen return-screen">
      <div class="return-sky">
        <span class="return-plane">ICN → YOUR CITY</span>
        <span class="return-cloud return-cloud--one"></span>
        <span class="return-cloud return-cloud--two"></span>
        <span class="return-sun"></span>
        <div class="return-city"></div>
      </div>
      <header class="return-head">
        ${brandMark()}
        <span>11 APR 2027 / 12:40</span>
      </header>
      <section class="return-copy">
        <span class="eyebrow">FLIGHT HOME</span>
        <h1>SOME THINGS<br /><em>COME HOME WITH YOU.</em></h1>
        <p>手机相册里是照片，行李箱里是周边。还有一些东西，已经被写进手账，带回来了。</p>
        <div class="return-stats">
          <span><strong>02</strong>DAYS</span>
          <span><strong>08</strong>STOPS</span>
          <span><strong>12</strong>THINGS</span>
        </div>
        <button class="primary-button primary-button--light" id="return-home" type="button">
          回到房间，把桌面整理好 ${icon("arrow")}
        </button>
      </section>
      <div class="return-ticket">
        <span>PASSENGER / ${state.nickname ? escapeHtml(state.nickname).toUpperCase() : "TRACE"}</span>
        <strong>SEOUL ICN</strong>
        <i></i>
        <b>YOUR CITY</b>
        <small>BOARDING CLOSED</small>
      </div>
    </main>
  `;
}

function bindReturn() {
  document.querySelector("#return-home")?.addEventListener("click", () => go("ending"));
}

const FINAL_ITEMS = [
  { id: "journal", label: "JOURNAL", x: 11, y: 49, w: 208, h: 232, z: 3, rotation: -6 },
  { id: "passport", label: "PASSPORT", x: 3, y: 11, w: 166, h: 148, z: 4, rotation: -4 },
  { id: "boarding", label: "BOARDING PASS", x: 28, y: 10, w: 190, h: 86, z: 2, rotation: 4 },
  { id: "ticket", label: "CONCERT TICKET", x: 57, y: 12, w: 184, h: 92, z: 5, rotation: -3 },
  { id: "wristband", label: "WRISTBAND", x: 73, y: 16, w: 126, h: 96, z: 6, rotation: 8 },
  { id: "photocard", label: "PHOTOCARD", x: 76, y: 37, w: 136, h: 170, z: 7, rotation: 7 },
  { id: "lightstick", label: "LIGHT STICK", x: 45, y: 38, w: 124, h: 304, z: 9, rotation: -16 },
  { id: "ball", label: "CORTIS BALL", x: 65, y: 61, w: 122, h: 136, z: 8, rotation: -5 },
  { id: "polaroid", label: "POLAROID", x: 31, y: 54, w: 142, h: 166, z: 6, rotation: 5 },
  { id: "pouch", label: "TICKET POUCH", x: 5, y: 79, w: 220, h: 112, z: 4, rotation: 2 },
  { id: "acai", label: "CORTIS GIFT", x: 39, y: 78, w: 178, h: 116, z: 5, rotation: -3 },
  { id: "routeItem", label: "SEOUL TRACE", x: 64, y: 80, w: 146, h: 118, z: 5, rotation: 4 },
];


/* -------------------------------------------------------------------------- */
/* The fan                                                                   */
/* -------------------------------------------------------------------------- */
/* Laying the twelve things out as an overlapping hand of cards. The fan is a */
/* set of positions, not a mode: the cards can still be dragged out of it.   */

const FAN_LAYOUT = (() => {
  const count = FINAL_ITEMS.length;
  // Two rows of six: a back row peeking out behind a front row. A single row
  // of twelve hides most of the cards behind each other.
  const perRow = Math.ceil(count / 2);
  const step = 6.4; // percent of the desk width between neighbours
  const spread = 3.4; // degrees of rotation at the ends of the fan
  return FINAL_ITEMS.map((item, index) => {
    const row = index % 2 === 0 ? 0 : 1;
    const inRow = Math.floor(index / 2);
    const rowsInThisRow = row === 0 ? perRow : count - perRow;
    const offset = inRow - (rowsInThisRow - 1) / 2;
    const t = rowsInThisRow > 1 ? offset / ((rowsInThisRow - 1) / 2) : 0;
    return {
      id: item.id,
      x: 50 + offset * step,
      // The front row sits lower and slightly narrower, so the back row
      // shows above it.
      y: (row === 0 ? 44 : 56) - Math.cos(t * 1.25) * 8 + Math.abs(t) * 3,
      rotation: t * spread + (row === 0 ? -1.6 : 1.6),
      z: index + 1,
    };
  });
})();

function applyFanLayout() {
  const byId = new Map(FAN_LAYOUT.map((entry) => [entry.id, entry]));
  state.deskPositions = {};
  for (const item of FINAL_ITEMS) {
    const place = byId.get(item.id);
    if (!place) continue;
    state.deskPositions[item.id] = {
      x: place.x,
      y: place.y,
      rotation: place.rotation,
      z: place.z,
    };
  }
  saveState();
}

/* The cards are placed by their top-left corner, at a percentage of the
 * desk. The percentages were chosen for a desk about 1100px wide; on a
 * phone the desk is only ~330px, so a card that starts at 57% starts 188px
 * in and lands squarely on top of the boarding pass.
 *
 * The desk is narrow enough that the fixed pixel widths no longer fit, so
 * on a phone the collage is re-spread: the right-hand column moves in, and
 * the middle cards step left to clear each other. The cards still overlap
 * — it is a desk of things, not a list — but no card covers another's
 * words.
 *
 * These positions were checked against the real card sizes at the phone
 * scale (0.56) on a 330px desk; see the plan in `优化方案.md`. */
const NARROW_DESK_POSITIONS = {
  passport: { x: 2, y: 7 },
  ticket: { x: 54, y: 9 },
  boarding: { x: 18, y: 25 },
  wristband: { x: 72, y: 27 },
  lightstick: { x: 8, y: 33 },
  journal: { x: 0, y: 53 },
  polaroid: { x: 34, y: 44 },
  photocard: { x: 68, y: 40 },
  ball: { x: 60, y: 60 },
  pouch: { x: 2, y: 76 },
  acai: { x: 44, y: 82 },
  routeItem: { x: 70, y: 84 },
};

function endingPosition(item) {
  const saved = state.deskPositions[item.id];
  if (saved) {
    return {
      x: saved.x,
      y: saved.y,
      z: saved.z,
      rotation: saved.rotation,
    };
  }
  // A saved position is the visitor's own arrangement and is left alone.
  // The default layout is re-spread on a narrow desk.
  if (window.matchMedia("(max-width: 620px)").matches && NARROW_DESK_POSITIONS[item.id]) {
    const narrow = NARROW_DESK_POSITIONS[item.id];
    return { x: narrow.x, y: narrow.y, z: item.z, rotation: item.rotation };
  }
  return {
    x: item.x,
    y: item.y,
    z: item.z,
    rotation: item.rotation,
  };
}

function renderEndingDeskItem(item) {
  const position = endingPosition(item);
  const member = state.members.length === 5 ? null : selectedMembers()[0];
  const acaiCard = state.acaiCard ? getAcaiCardData(state.acaiCard) : null;
  const light = LIGHT_COLORS[state.lightColor];
  const mode = LIGHT_MODES[state.lightMode];
  const momentImage = STAGE_FRAMES[state.momentFrame] || STAGE_FRAMES[0];
  const content = {
    journal: `
      <div class="final-journal">
        <img src="${coverById(state.cover).src}" alt="" />
        <span><strong>LIGHT</strong>TRACE<small>SEOUL · 2027</small></span>
        <img class="final-journal-mark" src="assets/logos/mark-cream.png" alt="" />
      </div>
    `,
    passport: `
      <div class="final-passport">
        <img src="assets/passport/passport-illustrated.webp" alt="" />
        <span>OPEN / 0410</span>
      </div>
    `,
    boarding: `
      <div class="final-boarding">
        <span>BOARDING PASS</span>
        <strong>YOUR CITY → ICN</strong>
        <small>09 APR 2027 · GATE 24</small>
        <i></i><b>TRACE</b>
      </div>
    `,
    ticket: `
      <div class="final-ticket">
        <small>ADMIT ONE</small>
        <strong>CORTIS TOUR<br />LIGHT TRACE</strong>
        <span>10 APR / 18:30</span>
        <b>KSPO DOME</b>
      </div>
    `,
    wristband: `
      <div class="final-wristband">
        <span>KSPO<br />DOME</span>
        <small>0410</small>
      </div>
    `,
    photocard: `
      <div class="final-photocard">
        <img src="${state.members.length === 5 ? "assets/group/group-2.webp" : member?.alternate || "assets/group/group-2.webp"}" alt="" />
        <span>${state.members.length === 5 ? "CORTIS" : member?.name || "TRACE"}</span>
        <img class="mini-card-mark" src="assets/logos/mark-black.png" alt="" />
      </div>
    `,
    lightstick: `
      <div class="final-lightstick" data-mode="${mode}" style="--stick-color:${light.color};--stick-glow:${light.color}88">
        <span class="final-stick-glow"></span>
        <img src="assets/products/lightstick-memory.png" alt="CORTIS 官方应援棒" draggable="false" />
        <span class="final-stick-tape">MY LIGHT / 0410</span>
      </div>
    `,
    ball: `
      <div class="final-ball">
        <img src="assets/products/cortis-ball-green.png" alt="绿色 CORTIS Ball" />
      </div>
    `,
    polaroid: `
      <div class="final-polaroid">
        <img src="${momentImage}" alt="演唱会拍立得" />
        <span>LIGHT TRACE · 04.10</span>
      </div>
    `,
    pouch: `
      <div class="final-pouch">
        <span class="pouch-card">T-MONEY<br /><strong>SEOUL</strong></span>
        <span class="pouch-receipt">대성식당<br />₩ 18,000<br />04.09</span>
        <span class="pouch-receipt pouch-receipt--two">OAKBERRY<br />₩ 8,900</span>
      </div>
    `,
    acai: `
      <div class="final-acai">
        <span class="acai-sleeve"><img src="assets/logos/mark-black.png" alt="" /><strong>OAKBERRY<br />× CORTIS</strong></span>
        <span class="acai-small-card"><img src="${acaiCard?.image || selectedMembers()[0]?.alternate || "assets/group/group-2.webp"}" alt="" /></span>
      </div>
    `,
    routeItem:
      state.day2Choice === "stillnice"
        ? `
          <div class="final-patch final-patch--${state.patchDesign || "sunset"}">
            <span>STILL<br />NICE</span><small>SEOUL</small>
          </div>
        `
        : `
          <div class="final-banner">
            <span>${state.supportSlogan === "always" ? "CORTIS, ALWAYS" : state.supportSlogan === "tonight" ? "TONIGHT WE TRACE" : "WE FOLLOW THE LIGHT"}</span>
            <small>CORTIS · LIGHT TRACE</small>
          </div>
        `,
  }[item.id];

  return `
    <div
      class="final-item final-item--${item.id}"
      data-final-item="${item.id}"
      tabindex="0"
      role="button"
      aria-label="${item.label}，可拖动、旋转"
      style="--x:${position.x}%;--y:${position.y}%;--w:${item.w}px;--h:${item.h}px;--r:${position.rotation}deg;--z:${position.z}"
    >
      <span class="final-item-grab">${item.label}</span>
      ${content}
    </div>
  `;
}

function renderEnding() {
  return `
    <main class="screen ending-screen">
      <header class="ending-head">
        ${brandMark("brand-lockup--large")}
        <div class="ending-title">
          <span>THE JOURNEY COMES HOME</span>
          <h1>回来了，<em>但桌面不一样了。</em></h1>
        </div>
        <div class="ending-counter">
          <strong>12</strong>
          <span>THINGS<br />FROM SEOUL</span>
        </div>
      </header>

      <section class="ending-desk-wrap">
        <div class="ending-pegboard" aria-hidden="true"></div>
        <div class="end-shelf end-shelf--top" aria-hidden="true"></div>
        <div class="end-shelf end-shelf--left" aria-hidden="true"></div>
        <div class="end-shelf end-shelf--bottom" aria-hidden="true"></div>
        <div class="desk-guide guide-one">PEGBOARD DISPLAY / SEOUL TRACE</div>
        <div class="desk-guide guide-two">DRAG · ROTATE · STACK</div>
        <div class="ending-items" id="ending-items">
          ${FINAL_ITEMS.map(renderEndingDeskItem).join("")}
        </div>
      </section>

      <aside class="ending-tools">
        <span>FINAL DESK</span>
        <button type="button" id="save-cover">
          ${icon("camera")}
          <strong>SAVE 4:5</strong>
          <small>保存旅程封面</small>
        </button>
        <button type="button" id="reset-layout">
          ${icon("rotate")}
          <strong>ARRANGE</strong>
          <small>恢复初始摆放</small>
        </button>
        <button type="button" data-go="journal">
          ${icon("journal")}
          <strong>JOURNAL</strong>
          <small>再翻一翻手账</small>
        </button>
        <button type="button" data-action="reset">
          ${icon("rotate")}
          <strong>REPLAY</strong>
          <small>从第一天再走一次</small>
        </button>
        <p>拖动物品改变位置。选中后用滚轮或 R 键旋转。</p>
      </aside>

      <footer class="ending-footer">
        <span>${state.nickname ? escapeHtml(state.nickname).toUpperCase() : "MY"} TRACE · SEOUL 2027</span>
        <span>04.09 — 04.11</span>
      </footer>
    </main>
  `;
}

function bindEnding() {
  const items = [...document.querySelectorAll("[data-final-item]")];
  const desk = document.querySelector("#ending-items");
  const animate = !state.endingSeen;

  // Mark the ending as seen straight away: tapping ARRANGE while the
  // entrance is still running re-renders the screen, and the items should
  // not replay the whole staggered animation from the top.
  state.endingSeen = true;
  saveState();

  items.forEach((item, index) => {
    if (animate) {
      window.setTimeout(() => item.classList.add("is-visible"), 180 + index * 230);
    } else {
      item.classList.add("is-visible");
    }

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;
    let currentLeft = 0;
    let currentTop = 0;
    let moved = false;

    item.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startY = event.clientY;
      const rect = item.getBoundingClientRect();
      const deskRect = desk.getBoundingClientRect();
      initialLeft = rect.left - deskRect.left;
      initialTop = rect.top - deskRect.top;
      currentLeft = initialLeft;
      currentTop = initialTop;
      item.setPointerCapture(event.pointerId);
      item.classList.add("is-dragging");
      bringToFront(item);
    });

    item.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (Math.hypot(dx, dy) > 3) moved = true;
      const deskRect = desk.getBoundingClientRect();
      currentLeft = Math.max(0, Math.min(initialLeft + dx, deskRect.width - item.offsetWidth));
      currentTop = Math.max(0, Math.min(initialTop + dy, deskRect.height - item.offsetHeight));
      item.style.setProperty("--x", `${currentLeft}px`);
      item.style.setProperty("--y", `${currentTop}px`);
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      item.classList.remove("is-dragging");
      const deskRect = desk.getBoundingClientRect();
      currentLeft = Math.max(0, Math.min(currentLeft, deskRect.width - item.offsetWidth));
      currentTop = Math.max(0, Math.min(currentTop, deskRect.height - item.offsetHeight));
      const x = (currentLeft / deskRect.width) * 100;
      const y = (currentTop / deskRect.height) * 100;

      const current = getSavedPosition(item.dataset.finalItem);
      state.deskPositions[item.dataset.finalItem] = {
        ...current,
        x,
        y,
        z: Number(item.style.getPropertyValue("--z")) || current.z,
        rotation: current.rotation,
      };
      item.style.setProperty("--x", `${x}%`);
      item.style.setProperty("--y", `${y}%`);
      saveState();
    };

    item.addEventListener("pointerup", endDrag);
    item.addEventListener("pointercancel", endDrag);

    item.addEventListener("wheel", (event) => {
      // Only the selected item reacts to the wheel; anywhere else the wheel
      // should keep scrolling the page instead of spinning a random item.
      if (document.activeElement !== item) return;
      event.preventDefault();
      rotateItem(item, event.deltaY > 0 ? 4 : -4);
    }, { passive: false });

    item.addEventListener("dblclick", () => bringToFront(item));

    item.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (key === "r") {
        event.preventDefault();
        rotateItem(item, event.shiftKey ? -5 : 5);
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        bringToFront(item);
      }
      if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        moveItemByKeyboard(item, event.key);
      }
    });
  });

  document.querySelector("#reset-layout")?.addEventListener("click", () => {
    applyFanLayout();
    render({ animate: false });
    showToast("十二件物品摊成了一副牌。");
  });

  document.querySelector("#save-cover")?.addEventListener("click", async () => {
    const button = document.querySelector("#save-cover");
    button.classList.add("is-working");
    try {
      await ensureExportData();
      await exportJourneyCover();
      showToast("4:5 旅程封面已保存。");
    } catch (error) {
      console.error(error);
      showToast("封面生成失败，请稍后再试。");
    } finally {
      button.classList.remove("is-working");
    }
  });
}

function getSavedPosition(id) {
  const item = FINAL_ITEMS.find((entry) => entry.id === id);
  const saved = state.deskPositions[id];
  return {
    x: saved?.x ?? item.x,
    y: saved?.y ?? item.y,
    z: saved?.z ?? item.z,
    rotation: saved?.rotation ?? item.rotation,
  };
}

function bringToFront(item) {
  const id = item.dataset.finalItem;
  const maxZ = Math.max(...FINAL_ITEMS.map((entry) => getSavedPosition(entry.id).z), 1);
  const position = getSavedPosition(id);
  state.deskPositions[id] = { ...position, z: maxZ + 1 };
  item.style.setProperty("--z", maxZ + 1);
  item.classList.remove("is-stacked");
  void item.offsetWidth;
  item.classList.add("is-stacked");
  window.setTimeout(() => item.classList.remove("is-stacked"), 380);
  saveState();
}

function rotateItem(item, amount) {
  const id = item.dataset.finalItem;
  const position = getSavedPosition(id);
  const rotation = Math.max(-35, Math.min(35, position.rotation + amount));
  state.deskPositions[id] = { ...position, rotation };
  item.style.setProperty("--r", `${rotation}deg`);
  saveState();
}

function moveItemByKeyboard(item, key) {
  const id = item.dataset.finalItem;
  const position = getSavedPosition(id);
  const step = 2;

  // Clamp against the item's own footprint, not a fixed percentage, so a
  // large piece (the light stick, the passport) cannot be pushed past the
  // edge of the desk.
  const desk = document.querySelector("#ending-items");
  const deskRect = desk?.getBoundingClientRect();
  const itemWidth = item.offsetWidth || 0;
  const itemHeight = item.offsetHeight || 0;
  const maxX = deskRect?.width
    ? Math.max(0, ((deskRect.width - itemWidth) / deskRect.width) * 100)
    : 88;
  const maxY = deskRect?.height
    ? Math.max(0, ((deskRect.height - itemHeight) / deskRect.height) * 100)
    : 84;

  if (key === "ArrowLeft") position.x = Math.max(0, position.x - step);
  if (key === "ArrowRight") position.x = Math.min(maxX, position.x + step);
  if (key === "ArrowUp") position.y = Math.max(0, position.y - step);
  if (key === "ArrowDown") position.y = Math.min(maxY, position.y + step);

  state.deskPositions[id] = position;
  item.style.setProperty("--x", `${position.x}%`);
  item.style.setProperty("--y", `${position.y}%`);
  saveState();
}

/* The 1.8 MB base64 export dataset is only needed for the canvas export on the
   ending screen, so it is loaded on demand instead of on every page load. */
function ensureExportData() {
  if (window.EXPORT_IMAGE_DATA) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "assets/export-images.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Export image data failed to load"));
    document.head.appendChild(script);
  });
}

/* Resolved once per export so every drawing routine shares the same fonts
   and palette the live page uses. */
const exportTheme = {
  display: '"Arial Narrow", sans-serif',
  body: '"Arial", sans-serif',
  ink: "#182038",
  blue: "#2f57e8",
};

async function exportJourneyCover() {
  // Wait for webfonts so the exported cover matches what the page shows.
  // `document.fonts` is missing on very old browsers — skip the wait there.
  try {
    if (document.fonts?.ready) {
      // `document.fonts.ready` only settles the fonts the page has already
      // asked for. A screen that never rendered a Barlow Condensed heading
      // would leave the face unloaded, so request the weights explicitly
      // before waiting.
      if (document.fonts.load) {
        await Promise.all([
          document.fonts.load('700 20px "Barlow Condensed"'),
          document.fonts.load('900 20px "Barlow Condensed"'),
        ]).catch(() => {});
      }
      await document.fonts.ready;
    }
  } catch {
    // Font loading API unavailable; the fallback stack still renders.
  }

  // Read the live CSS custom properties so the export never drifts from
  // the palette the page is actually using.
  const styles = getComputedStyle(document.documentElement);
  const displayFont = styles.getPropertyValue("--font-display").trim();
  const bodyFont = styles.getPropertyValue("--font-body").trim();
  const inkColor = styles.getPropertyValue("--ink").trim();
  const blueColor = styles.getPropertyValue("--blue").trim();

  exportTheme.display = displayFont || exportTheme.display;
  exportTheme.body = bodyFont || exportTheme.body;
  exportTheme.ink = inkColor || exportTheme.ink;
  exportTheme.blue = blueColor || exportTheme.blue;

  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 1250;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f7f4ec";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(23, 31, 52, 0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1000; x += 25) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1250);
    ctx.stroke();
  }
  for (let y = 0; y <= 1250; y += 25) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1000, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = exportTheme.ink;
  ctx.lineWidth = 3;
  roundedRect(ctx, 48, 42, 904, 1166, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = exportTheme.ink;
  ctx.font = '700 54px ' + exportTheme.display;
  ctx.fillText("LIGHT TRACE", 82, 118);
  ctx.font = '500 18px ' + exportTheme.body;
  ctx.fillText("SEOUL JOURNAL · 09—11 APR 2027", 82, 152);
  ctx.fillStyle = exportTheme.blue;
  ctx.fillRect(82, 176, 110, 7);

  ctx.strokeStyle = exportTheme.ink;
  roundedRect(ctx, 72, 210, 856, 890, 8);
  ctx.fillStyle = "#faf9f4";
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(24, 32, 56, 0.12)";
  for (let x = 92; x < 920; x += 24) {
    for (let y = 230; y < 1080; y += 24) {
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const deskRect = { left: 72, top: 210, width: 856, height: 890 };
  const light = LIGHT_COLORS[state.lightColor];
  const member = state.members.length === 5 ? null : selectedMembers()[0];
  const images = {
    ball: await loadImage("assets/products/cortis-ball-green.png"),
    member: await loadImage(
      state.members.length === 5
        ? "assets/group/group-2.webp"
        : member?.alternate || "assets/group/group-2.webp",
    ),
    moment: await loadImage(STAGE_FRAMES[state.momentFrame] || STAGE_FRAMES[0]),
    cover: await loadImage(coverById(state.cover).src),
    lightstick: await loadImage("assets/products/lightstick-memory.png"),
    passport: await loadImage("assets/passport/passport-illustrated.webp"),
  };

  for (const item of FINAL_ITEMS) {
    const position = getSavedPosition(item.id);
    const x = deskRect.left + (position.x / 100) * deskRect.width;
    const y = deskRect.top + (position.y / 100) * deskRect.height;
    drawExportItem(ctx, item, position, x, y, images, light);
  }

  ctx.fillStyle = exportTheme.ink;
  ctx.font = '700 24px ' + exportTheme.display;
  ctx.fillText(`${state.nickname ? state.nickname.toUpperCase() : "MY"} TRACE`, 82, 1160);
  ctx.textAlign = "right";
  ctx.fillText("12 THINGS FROM SEOUL", 918, 1160);
  ctx.textAlign = "left";

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 1));
  if (!blob) throw new Error("Canvas export failed");
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `light-trace-seoul-${state.nickname || "journey"}.png`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function drawExportItem(ctx, item, position, x, y, images, light) {
  const member = state.members.length === 5 ? null : selectedMembers()[0];
  ctx.save();
  ctx.translate(x + item.w / 2, y + item.h / 2);
  ctx.rotate((position.rotation * Math.PI) / 180);
  ctx.translate(-item.w / 2, -item.h / 2);

  if (item.id === "journal") {
    ctx.fillStyle = exportTheme.ink;
    ctx.fillRect(8, 8, item.w, item.h);
    ctx.drawImage(images.cover, 0, 0, item.w, item.h);
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.fillRect(18, 18, item.w - 36, 1);
  } else if (item.id === "passport") {
    if (images.passport?.naturalWidth) {
      const scale = Math.min(item.w / images.passport.naturalWidth, item.h / images.passport.naturalHeight);
      const width = images.passport.naturalWidth * scale;
      const height = images.passport.naturalHeight * scale;
      ctx.save();
      ctx.shadowColor = "rgba(23, 32, 56, 0.18)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 5;
      ctx.shadowOffsetY = 7;
      ctx.drawImage(images.passport, (item.w - width) / 2, (item.h - height) / 2, width, height);
      ctx.restore();
    }
  } else if (item.id === "boarding" || item.id === "ticket") {
    ctx.fillStyle = item.id === "ticket" ? exportTheme.blue : "#ffffff";
    ctx.fillRect(0, 0, item.w, item.h);
    ctx.strokeStyle = exportTheme.ink;
    ctx.strokeRect(0, 0, item.w, item.h);
    ctx.fillStyle = item.id === "ticket" ? "#ffffff" : exportTheme.ink;
    ctx.font = '700 14px ' + exportTheme.display;
    ctx.fillText(item.id === "ticket" ? "CORTIS TOUR" : "BOARDING PASS", 14, 24);
    ctx.font = '700 20px ' + exportTheme.display;
    ctx.fillText(item.id === "ticket" ? "LIGHT TRACE" : "YOUR CITY → ICN", 14, 50);
    ctx.font = '500 10px ' + exportTheme.body;
    ctx.fillText(item.id === "ticket" ? "KSPO DOME · 18:30" : "09 APR 2027", 14, 72);
  } else if (item.id === "wristband") {
    ctx.strokeStyle = "#ff6c3b";
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.ellipse(item.w / 2, item.h / 2, 44, 31, -0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(item.w / 2 - 27, item.h / 2 - 15, 54, 30);
    ctx.fillStyle = exportTheme.ink;
    ctx.font = '700 10px ' + exportTheme.body;
    ctx.fillText("KSPO", item.w / 2 - 16, item.h / 2 + 3);
  } else if (item.id === "photocard") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, item.w, item.h);
    drawCoverImage(ctx, images.member, 8, 8, item.w - 16, item.h - 42);
    ctx.fillStyle = exportTheme.ink;
    ctx.font = '700 13px ' + exportTheme.display;
    ctx.fillText(state.members.length === 5 ? "CORTIS" : member?.name || "TRACE", 10, item.h - 12);
  } else if (item.id === "lightstick") {
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.fillStyle = light.color;
    ctx.beginPath();
    ctx.ellipse(item.w / 2, item.h * 0.37, item.w * 0.26, item.h * 0.31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(images.lightstick, 0, 0, item.w, item.h);
  } else if (item.id === "ball") {
    ctx.drawImage(images.ball, 0, 0, item.w, item.h);
  } else if (item.id === "polaroid") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, item.w, item.h);
    drawCoverImage(ctx, images.moment, 10, 10, item.w - 20, item.h - 38);
    ctx.fillStyle = exportTheme.ink;
    ctx.font = '500 10px ' + exportTheme.body;
    ctx.fillText("LIGHT TRACE · 04.10", 12, item.h - 12);
  } else if (item.id === "pouch") {
    ctx.fillStyle = "rgba(207,239,236,.72)";
    ctx.fillRect(0, 0, item.w, item.h);
    ctx.strokeStyle = exportTheme.ink;
    ctx.strokeRect(0, 0, item.w, item.h);
    ctx.fillStyle = "#ffbd4a";
    ctx.fillRect(18, 18, 74, 52);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(105, 16, 72, 78);
    ctx.fillStyle = exportTheme.ink;
    ctx.font = '700 10px ' + exportTheme.body;
    ctx.fillText("T-MONEY", 24, 42);
    ctx.fillText("RECEIPT", 112, 37);
  } else if (item.id === "acai") {
    ctx.fillStyle = "#f0d7fb";
    ctx.fillRect(0, 0, item.w, item.h);
    ctx.fillStyle = "#8e44b8";
    ctx.font = '700 15px ' + exportTheme.display;
    ctx.fillText("OAKBERRY × CORTIS", 12, 26);
    drawCoverImage(ctx, images.member, 12, 38, 70, 70);
  } else if (item.id === "routeItem") {
    ctx.fillStyle = state.day2Choice === "stillnice" ? "#b5e43d" : "#ffffff";
    ctx.fillRect(0, 0, item.w, item.h);
    ctx.strokeStyle = exportTheme.ink;
    ctx.strokeRect(0, 0, item.w, item.h);
    ctx.fillStyle = exportTheme.ink;
    ctx.font = '700 14px ' + exportTheme.display;
    ctx.fillText(state.day2Choice === "stillnice" ? "STILL NICE" : "WE FOLLOW THE LIGHT", 10, item.h / 2);
  }

  ctx.restore();
}

function roundedRect(ctx, x, y, width, height, radius) {
  roundRectPath(ctx, x, y, width, height, radius);
}

function roundRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawCoverImage(ctx, image, x, y, width, height) {
  if (!image?.naturalWidth) return;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    // EXPORT_IMAGE_DATA was generated for the original .png paths; look both up
    // so the canvas export keeps working after images moved to .webp.
    const exportData = window.EXPORT_IMAGE_DATA;
    image.src = exportData?.[src] || exportData?.[src.replace(/\.webp$/, ".png")] || src;
  });
}

