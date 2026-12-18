/* -------------------------------------------------------------------------- */
/* Screens Route                                                             */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Route map                                                                  */
/* -------------------------------------------------------------------------- */

function phoneStatusBar() {
  return `
    <div class="phone-status-bar">
      <span>21:47</span>
      <span class="status-island"></span>
      <span>5G &nbsp; 88%</span>
    </div>
  `;
}

function phoneNav(active) {
  return `
    <nav class="phone-nav" aria-label="手账导航">
      <button type="button" data-nav="map" class="${active === "map" ? "is-active" : ""}">
        ${icon("map")}<span>路线</span>
      </button>
      <button type="button" data-nav="journal" class="${active === "journal" ? "is-active" : ""}">
        ${icon("journal")}<span>手账</span>
      </button>
      <button type="button" data-nav="camera" class="${active === "camera" ? "is-active" : ""}" disabled>
        ${icon("camera")}<span>桌面</span>
      </button>
    </nav>
  `;
}

function routePathForDay(day) {
  const points = dayPlaces(day)
    .map((place) => `${place.x},${place.y}`)
    .join(" ");
  return `<polyline points="${points}" fill="none" vector-effect="non-scaling-stroke"></polyline>`;
}

/* -------------------------------------------------------------------------- */
/* The route gallery                                                          */
/* -------------------------------------------------------------------------- */
/* The stops laid out on an arc that bends away at the edges. Dragging moves   */
/* the arc; the stop nearest the centre is the active one.                     */

const ROUTE_GALLERY_BEND = 2.4;

function routeGalleryMarkup(places) {
  return `
    <div class="route-gallery" id="route-gallery" data-bend="${ROUTE_GALLERY_BEND}">
      <div class="route-gallery__track" id="route-gallery-track">
        ${places
          .map(
            (place, index) => `
              <button
                class="gallery-stop ${state.visited.includes(place.id) ? "is-visited" : ""}"
                type="button"
                data-gallery-index="${index}"
                data-place="${place.id}"
                aria-label="${place.name}，${place.ko}"
              >
                <span class="gallery-stop__card">
                  <span class="gallery-stop__no">${String(place.order).padStart(2, "0")}</span>
                  <strong>${escapeHtml(place.name)}</strong>
                  <small>${escapeHtml(place.ko)}</small>
                  <img
                    class="gallery-stop__pin"
                    src="assets/travel/travel-map-pin.webp"
                    alt=""
                    aria-hidden="true"
                  />
                </span>
              </button>
            `,
          )
          .join("")}
      </div>
      <span class="route-gallery__hint">拖动查看路线 · 点击前往</span>
    </div>
  `;
}

function mountRouteGallery(root) {
  if (!root) return null;
  const track = root.querySelector("#route-gallery-track");
  if (!track) return null;

  const stops = [...track.querySelectorAll(".gallery-stop")];
  if (!stops.length) return null;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let position = 0;
  let target = 0;
  let dragging = false;
  let startX = 0;
  let startTarget = 0;
  let raf = 0;

  const clampTarget = (v) => Math.max(-1.2, Math.min(stops.length - 0.2, v));
  const spacing = () => Math.min((root.clientWidth || 1) * 0.62, 168);

  const layout = () => {
    const width = root.clientWidth || 1;
    const bend = Number(root.dataset.bend || ROUTE_GALLERY_BEND);
    const step = spacing();

    stops.forEach((stop, index) => {
      const offset = index - position;
      // The arc: cards near the centre sit flat, the ones at the edges tilt
      // and drop away.
      const curve = Math.sin(Math.max(-1, Math.min(1, offset / 2.2)) * (Math.PI / 2));
      const rotation = -curve * bend * 5;
      const lift = Math.abs(curve) * 26;
      const scale = 1 - Math.abs(curve) * 0.13;
      const opacity = Math.max(0.16, 1 - Math.abs(offset) * 0.3);
      // The card is centred on its own position, then pushed along the arc.
      stop.style.transform =
        "translate(calc(-50% + " + (offset * step) + "px), -50%) " +
        "translateY(" + lift + "px) rotate(" + rotation + "deg) scale(" + scale + ")";
      stop.style.opacity = String(opacity);
      stop.style.zIndex = String(100 - Math.round(Math.abs(offset) * 10));
      stop.classList.toggle("is-active", Math.abs(offset) < 0.5);
    });
  };

  const tick = () => {
    raf = 0;
    const next = reduce ? target : position + (target - position) * 0.16;
    if (Math.abs(target - next) < 0.001) {
      position = target;
    } else {
      position = next;
      raf = requestAnimationFrame(tick);
    }
    layout();
  };

  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const goTo = (index) => {
    target = clampTarget(index);
    wake();
  };

  root.addEventListener("pointerdown", (event) => {
    dragging = true;
    startX = event.clientX;
    startTarget = target;
    root.setPointerCapture?.(event.pointerId);
  });

  root.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const delta = (event.clientX - startX) / spacing();
    target = clampTarget(startTarget - delta);
    position = target;
    layout();
    wake();
  });

  const endDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    try {
      if (root.hasPointerCapture?.(event.pointerId)) root.releasePointerCapture(event.pointerId);
    } catch {}
    target = clampTarget(Math.round(target));
    wake();
  };

  root.addEventListener("pointerup", endDrag);
  root.addEventListener("pointercancel", endDrag);

  root.addEventListener("click", (event) => {
    const stop = event.target.closest("[data-gallery-index]");
    if (!stop) return;
    const index = Number(stop.dataset.galleryIndex);
    // Clicking the centred card opens that stop; clicking an off-centre one
    // brings it to the centre first.
    if (Math.abs(index - position) < 0.5) {
      const place = placeById(stop.dataset.place);
      if (place) {
        state.activePlace = place.id;
        saveState();
        go("place");
      }
    } else {
      goTo(index);
    }
  });

  root.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(Math.round(target) - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(Math.round(target) + 1);
    }
  });

  // ResizeObserver is missing in some test environments; the layout is
  // recomputed on drag anyway, so a missing observer only costs the
  // responsive re-layout.
  const resizeObserver =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => layout());
  resizeObserver?.observe(root);

  layout();
  wake();

  return {
    goTo,
    destroy: () => {
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
    },
  };
}

function renderMap() {
  const day = state.routeDay;
  const places = dayPlaces(day);
  const visitedCount = places.filter((place) => state.visited.includes(place.id)).length;
  const allVisited = visitedCount === places.length;
  const nextPlace = places.find((place) => !state.visited.includes(place.id));

  return `
    <main class="screen route-screen">
      <aside class="route-rail route-rail--left">
        <div>
          ${brandMark()}
          <span class="rail-index">SEOUL<br />JOURNAL<br />2027</span>
        </div>
        <div class="rail-flight">
          <span>YOUR CITY</span>
          <i></i>
          <strong>ICN</strong>
          <small>09 APR 2027</small>
        </div>
        <div class="rail-progress">
          <span>JOURNEY</span>
          <strong>${state.visited.length}<small>/ 8</small></strong>
          <div class="rail-progress-line"><i style="--progress:${state.visited.length / 8}"></i></div>
        </div>
        <button class="text-button" type="button" data-action="reset">重新开始</button>
      </aside>

      <section class="phone-shell route-phone">
        ${phoneStatusBar()}
        <div class="phone-content route-phone-content">
          <header class="app-head">
            <div>
              <span class="eyebrow">TRACE IN SEOUL</span>
              <h1>
                <span class="headline-name">${state.nickname ? `${escapeHtml(state.nickname)}的` : "我的"}</span>
                <span class="headline-route">追光路线</span>
              </h1>
            </div>
            ${memberAvatarStack()}
          </header>

          <div class="day-tabs" role="tablist" aria-label="选择日期">
            <button
              type="button"
              data-day="1"
              class="${day === 1 ? "is-active" : ""}"
              aria-selected="${day === 1}"
              role="tab"
            >
              <span>DAY 1</span>
              <strong>04.09</strong>
              <small>龙山 · 二村</small>
            </button>
            <button
              type="button"
              data-day="2"
              class="${day === 2 ? "is-active" : ""}"
              aria-selected="${day === 2}"
              role="tab"
            >
              <span>DAY 2</span>
              <strong>04.10</strong>
              <small>江南 · KSPO</small>
            </button>
          </div>

          <section class="mini-map" aria-label="首尔路线地图">
            <img
              class="mini-map-paper"
              src="assets/travel/travel-map-open.webp"
              alt=""
              aria-hidden="true"
            />
            <div class="mini-map-grid" aria-hidden="true"></div>
            <span class="map-road map-road--one" aria-hidden="true"></span>
            <span class="map-road map-road--two" aria-hidden="true"></span>
            <span class="map-river" aria-hidden="true"><i>한강 · HAN RIVER</i></span>
            <span class="map-area map-area--jongno">종로</span>
            <span class="map-area map-area--yongsan">용산</span>
            <span class="map-area map-area--gangnam">강남</span>
            <span class="map-area map-area--songpa">송파</span>
            <svg class="map-route-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              ${routePathForDay(day)}
            </svg>
            ${places
              .map(
                (place) => `
                  <button
                    class="map-pin ${state.visited.includes(place.id) ? "is-visited" : ""} ${nextPlace?.id === place.id ? "is-next" : ""}"
                    type="button"
                    data-place="${place.id}"
                    style="--x:${place.x}%;--y:${place.y}%;--pin-color:${place.color}"
                    aria-label="${place.name}，${place.ko}"
                  >
                    <span class="pin-bubble">${state.visited.includes(place.id) ? icon("check") : place.order}</span>
                    <span class="pin-label">${place.ko}</span>
                  </button>
                `,
              )
              .join("")}
          </section>

          <section class="route-card">
            <div class="route-card-copy">
              <span class="eyebrow">${allVisited ? "DAY COMPLETE" : `${visitedCount} OF ${places.length} STOPS`}</span>
              <strong>${
                day === 1
                  ? allVisited
                    ? "把 DAY 1 收进手账"
                    : nextPlace?.name
                  : allVisited
                    ? state.concertDone
                      ? "首尔的故事写完了"
                      : "演出时间到了"
                    : nextPlace?.name || "选择下午的路线"
              }</strong>
              <small>${
                day === 1
                  ? allVisited
                    ? "路线盖章完成，去贴照片吧。"
                    : "跟着地图一个点一个点走。"
                  : allVisited
                    ? state.concertDone
                      ? "去手账里回看最后一页。"
                      : "KSPO DOME · 18:30"
                    : "所有地点都可以重新进入。"
              }</small>
            </div>
            <button class="round-arrow" id="route-next" type="button" aria-label="继续路线">
              ${icon("arrow")}
            </button>
          </section>

          <p class="route-date">${day === 1 ? "FRI · 09 APR 2027" : "SAT · 10 APR 2027"}</p>
        </div>
        ${phoneNav("map")}
      </section>

      <aside class="route-rail route-rail--right">
        <div class="rail-note-card">
          <span>FAN NOTE / ${String(state.members.length).padStart(2, "0")}</span>
          ${
            selectedMembers()[0]
              ? `
                <img src="${state.members.length === 5 ? "assets/group/group-2.webp" : selectedMembers()[0].photo}" alt="" />
                <strong>${state.members.length === 5 ? "ALL OF CORTIS" : selectedMembers()[0].name}</strong>
                <p>${selectedMembers()[0].note}</p>
                <small>想象中的手账旁白</small>
              `
              : ""
          }
        </div>
        ${routeGalleryMarkup(places)}
      </aside>
    </main>
  `;
}

function bindMap() {
  mountRouteGallery(document.querySelector("#route-gallery"));
  document.querySelectorAll("[data-day]").forEach((button) => {
    button.addEventListener("click", () => {
      state.routeDay = Number(button.dataset.day);
      saveState();
      render();
    });
  });

  document.querySelectorAll("[data-place]").forEach((button) => {
    button.addEventListener("click", () => openPlace(button.dataset.place));
  });

  document.querySelectorAll("[data-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.nav === "journal") {
        state.journalDay = state.routeDay;
        go("journal");
      } else if (button.dataset.nav === "map") {
        render();
      }
    });
  });

  document.querySelector("#route-next")?.addEventListener("click", () => {
    const day = state.routeDay;
    const places = dayPlaces(day);
    const nextPlace = places.find((place) => !state.visited.includes(place.id));

    if (day === 1) {
      if (nextPlace) {
        openPlace(nextPlace.id);
      } else {
        state.journalDay = 1;
        go("journal");
      }
      return;
    }

    if (state.concertDone) {
      state.journalDay = 2;
      go("journal");
      return;
    }

    if (state.visited.includes("brooklyn") && !hasDay2Choice()) {
      go("choice");
      return;
    }

    if (nextPlace) {
      if ((nextPlace.id === "stillnice" || nextPlace.id === "kspo") && !hasDay2Choice()) {
        go("choice");
      } else {
        openPlace(nextPlace.id);
      }
      return;
    }

    go("concertGate");
  });
}

function openPlace(id) {
  if (!hasDay2Choice() && state.visited.includes("brooklyn") && (id === "stillnice" || id === "kspo")) {
    go("choice");
    return;
  }

  state.activePlace = id;
  if (id === "oakberry") {
    go("oakberry");
    return;
  }
  go("place");
}

/* -------------------------------------------------------------------------- */
/* Day 1 places                                                               */
/* -------------------------------------------------------------------------- */


/* -------------------------------------------------------------------------- */
/* Photo collage                                                              */
/*                                                                            */
/* Real photographs from the trip, framed like prints and collaged with the    */
/* sticker set. Each place has one hero shot and a few supporting frames;     */
/* the stop number rides on the hero shot as a taped-on label.                 */
/* -------------------------------------------------------------------------- */

const PLACE_COLLAGE = {
  daesung: {
    hero: "hero-1",
    strip: ["strip-1", "strip-2"],
    shot: "shot-1",
    caption: "大成食堂 · 종로",
    note: "第一顿热乎乎的午饭",
  },
  yukhoe: {
    hero: "hero-1",
    strip: ["strip-1", "strip-2"],
    caption: "肉脍延 · 남영",
    note: "认真吃一顿肉",
  },
  jikwha: {
    hero: "hero-1",
    strip: ["strip-1", "strip-2"],
    caption: "直火匠人 · 용산",
    note: "炭火和蒸汽",
  },
  ichon: {
    hero: "hero-1",
    strip: ["strip-1", "strip-2", "strip-3"],
    caption: "二村汉江公园 · 이촌",
    note: "等落日进画框",
  },
  oakberry: {
    hero: "hero-1",
    strip: ["strip-1", "strip-2", "strip-3", "strip-4"],
    caption: "OAKBERRY 明洞店",
    note: "一杯联名 ACAI",
  },
  brooklyn: {
    hero: "hero-1",
    strip: ["strip-1"],
    caption: "Brooklyn · 가로수길",
    note: "开演前叠一个汉堡",
  },
  stillnice: {
    hero: "hero-1",
    strip: ["strip-1", "strip-2", "strip-3"],
    shot: "shot-1",
    caption: "Still Nice · 강남",
    note: "挑一枚旧旧的布贴",
  },
  kspo: {
    hero: null,
    strip: [],
    caption: "KSPO DOME · 송파",
    note: "开场之前",
  },
};

function placeCollage(place) {
  const data = PLACE_COLLAGE[place.id];
  if (!data || !data.hero) {
    // No photographs for this stop yet — fall back to a plain caption card.
    return `
      <div class="place-collage place-collage--empty">
        <div class="collage-empty-card">
          <span class="collage-empty-no">${String(place.order).padStart(2, "0")}</span>
          <strong>${escapeHtml(place.name)}</strong>
          <small>${escapeHtml(place.ko)}</small>
        </div>
      </div>
    `;
  }

  const stopNo = String(place.order).padStart(2, "0");

  return `
    <div class="place-collage" data-place="${place.id}">
      <figure class="collage-hero">
        <img src="assets/places/${place.id}/${data.hero}.webp" alt="${escapeHtml(place.name)} · ${escapeHtml(place.ko)}" loading="lazy" decoding="async" />
        <span class="collage-tape collage-tape--hero" aria-hidden="true"></span>
      </figure>

      <figcaption class="collage-caption">
        <span class="collage-no">${stopNo}</span>
        <span class="collage-text">
          <strong>${escapeHtml(data.caption)}</strong>
          <small>${escapeHtml(data.note)}</small>
        </span>
      </figcaption>

      ${data.strip.length
        ? `<div class="collage-strip">
            ${data.strip
              .map(
                (file, index) => `
                  <figure class="collage-frame collage-frame--${index + 1}">
                    <img src="assets/places/${place.id}/${file}.webp" alt="" loading="lazy" decoding="async" />
                    <span class="collage-clip" aria-hidden="true"></span>
                  </figure>
                `,
              )
              .join("")}
          </div>`
        : ""}

      ${data.shot
        ? `<figure class="collage-shot">
            <img src="assets/places/${place.id}/${data.shot}.webp" alt="" loading="lazy" decoding="async" />
            <span class="collage-shot-tape" aria-hidden="true"></span>
          </figure>`
        : ""}

      <span class="collage-sticker collage-sticker--ticket" aria-hidden="true"></span>
      <span class="collage-sticker collage-sticker--pin" aria-hidden="true"></span>
      <span class="collage-sticker collage-sticker--scrap" aria-hidden="true"></span>
    </div>
  `;
}

function renderPlace() {
  const place = placeById(state.activePlace) || PLACES[0];
  const visited = state.visited.includes(place.id);
  const content = {
    daesung: placeDaesung(place, visited),
    yukhoe: placeYukhoe(place, visited),
    jikwha: placeJikwha(place, visited),
    ichon: placeIchon(place, visited),
    brooklyn: placeBrooklyn(place, visited),
    stillnice: placeStillNice(place, visited),
    kspo: placeKspo(place, visited),
  }[place.id];

  return `
    <main class="screen place-screen place-screen--${place.id}">
      <aside class="place-gallery">
        ${placeCollage(place)}
      </aside>

      <section class="place-panel">
        <header class="place-head">
          <button class="icon-button" data-go="map" aria-label="返回路线">${icon("back")}</button>
          <span>${place.type}</span>
          <span>STOP ${String(place.order).padStart(2, "0")}</span>
        </header>

        <div class="place-title-row">
          <div>
            <span class="eyebrow">${place.ko}</span>
            <h1>${place.name}</h1>
            <p>${place.short}</p>
          </div>
          <span class="place-index">${String(place.order).padStart(2, "0")}</span>
        </div>

        <div class="place-body">${content}</div>

        <footer class="place-footer">
          <a href="${place.link}" target="_blank" rel="noreferrer">
            <span>${place.address}</span>
            <strong>NAVER MAP ${icon("arrow")}</strong>
          </a>
          <button class="primary-button place-collect" id="place-collect" type="button">
            ${visited ? "再次盖章" : "盖章，收进手账"} ${icon("arrow")}
          </button>
        </footer>
      </section>
      <div class="place-stamp-layer" id="place-stamp-layer" aria-hidden="true">
        <img src="assets/logos/mark-black.png" alt="" />
        <strong>TRACE<br />SEOUL</strong>
        <span>${place.ko}</span>
      </div>
    </main>
  `;
}
function placeDaesung(place, visited) {
  const selected = state.selectedMeals.daesung;
  return `
    <div class="place-scene place-scene--restaurant">
      <div class="illustration-window">
        <span class="restaurant-sign">대성식당</span>
        <span class="restaurant-time">LUNCH · 12:20</span>
        <div class="restaurant-table">
          <span class="dish dish--one"></span>
          <span class="dish dish--two"></span>
          <span class="restaurant-steam steam--one"></span>
          <span class="restaurant-steam steam--two"></span>
        </div>
        <div class="restaurant-stool"></div>
        <div class="mv-target" id="mv-target" role="button" tabindex="0" aria-label="取景目标">
          <span>MV<br />TABLE</span>
        </div>
        <div class="phone-viewfinder" id="viewfinder" style="${state.daesungView ? "left:50%;top:56%;" : ""}">
          <i></i><i></i><i></i><i></i>
          <span>REC</span>
        </div>
      </div>
      
    </div>
<div class="place-task">
      <div class="task-heading">
        <span>01 / ORDER & FRAME</span>
        <strong>先点一份午餐，再找到那个熟悉的画面。</strong>
      </div>
      <div class="choice-row" role="group" aria-label="选择午餐">
        ${[
          ["beef", "酱牛排定食"],
          ["stew", "热汤定食"],
          ["noodle", "凉面套餐"],
        ]
          .map(
            ([id, name]) => `
              <button class="choice-chip ${selected === id ? "is-selected" : ""}" type="button" data-meal="${id}">
                ${name}
              </button>
            `,
          )
          .join("")}
      </div>
      <p class="task-hint ${state.daesungView ? "is-done" : ""}" id="daesung-hint">
        ${state.daesungView ? "取景成功。这个角度很像记忆里的一帧。" : "拖动手机取景框到画面里的高亮餐桌上。"}
      </p>
    </div>
  `;
}

function placeYukhoe(place, visited) {
  const selected = state.selectedMeals.yukhoe;
  return `
    <div class="place-scene place-scene--yukhoe">
      <div class="yukhoe-plate">
        <span class="egg-yolk"></span>
        <span class="beef-slice beef-slice--one"></span>
        <span class="beef-slice beef-slice--two"></span>
        <span class="beef-slice beef-slice--three"></span>
        <span class="pear-slice pear-slice--one"></span>
        <span class="pear-slice pear-slice--two"></span>
        <span class="sesame sesame--one"></span>
        <span class="sesame sesame--two"></span>
        <span class="sesame sesame--three"></span>
      </div>
      <span class="receipt-paper">
        <strong>육화연 남영본점</strong>
        <small>TABLE 08 · 19:12</small>
        <i></i><i></i><i></i>
      </span>
    </div>
<div class="place-task">
    <div class="task-heading">
      <span>02 / FULL MEAL</span>
      <strong>今天认真坐下来，吃一顿完整的饭。</strong>
    </div>
    <div class="menu-list" role="group" aria-label="选择晚餐">
      ${[
        ["yukhoe", "招牌生牛肉拌饭", "₩ 17,000"],
        ["bibimbap", "热石锅拌饭", "₩ 12,000"],
        ["cold", "冷面 + 生牛肉", "₩ 19,000"],
      ]
        .map(
          ([id, name, price]) => `
            <button class="menu-line ${selected === id ? "is-selected" : ""}" type="button" data-meal="${id}">
              <span>${name}</span><i></i><strong>${price}</strong>
            </button>
          `,
        )
        .join("")}
    </div>
    <p class="task-hint ${selected ? "is-done" : ""}">
      ${selected ? "菜单已记下。饭桌、热气和窗外的龙山都留在今天。" : "选一份真正想吃的。"}
    </p>
    </div>
    
  `;
}

function placeJikwha(place, visited) {
  return `
    <div class="place-scene place-scene--grill">
      <div class="grill">
        <span class="grill-coal"></span>
        <span class="grill-coal grill-coal--two"></span>
        <span class="meat meat--one ${state.jikwhaFlips >= 1 ? "is-flipped" : ""}"></span>
        <span class="meat meat--two ${state.jikwhaFlips >= 2 ? "is-flipped" : ""}"></span>
        <span class="meat meat--three ${state.jikwhaFlips >= 3 ? "is-flipped" : ""}"></span>
        <span class="grill-smoke smoke--one"></span>
        <span class="grill-smoke smoke--two"></span>
        <span class="grill-smoke smoke--three"></span>
      </div>
      <span class="grill-timer">FLIP COUNT<br /><strong>${Math.min(state.jikwhaFlips, 3)} / 3</strong></span>
    </div>
<div class="place-task">
    <div class="task-heading">
      <span>03 / DINNER</span>
      <strong>炭火已经旺了。让每一片都翻个面。</strong>
    </div>
    <button class="grill-button" id="grill-button" type="button" ${state.jikwhaFlips >= 3 ? "disabled" : ""}>
      <span class="grill-button-icon">↻</span>
      ${state.jikwhaFlips >= 3 ? "刚刚好" : "翻一片肉"}
    </button>
    <p class="task-hint ${state.jikwhaFlips >= 3 ? "is-done" : ""}">
      ${state.jikwhaFlips >= 3 ? "焦香刚刚好。把这张饭桌也夹进手账。" : "每翻一次，烟雾就会更香一点。"}
    </p>
    </div>
    
  `;
}

function placeIchon(place, visited) {
  return `
    <div class="place-scene place-scene--sunset">
      <div class="sunset-sky">
        <span class="sunset-sun" id="sunset-sun"></span>
        <span class="sunset-cloud cloud--one"></span>
        <span class="sunset-cloud cloud--two"></span>
        <span class="sunset-river"></span>
        <span class="sunset-bridge"></span>
        <span class="sunset-bank sunset-bank--left"></span>
        <span class="sunset-bank sunset-bank--right"></span>
      </div>
      <div class="camera-frame">
        <i></i><i></i><i></i><i></i>
        <span>ISO 200 · F2.8 · 1/500</span>
      </div>
      <div class="sunset-range">
        <span>SUNSET RANGE</span>
        <i><b id="sunset-progress"></b></i>
      </div>
    </div>
<div class="place-task">
    <div class="task-heading">
      <span>04 / HOLD THE LIGHT</span>
      <strong>等太阳落入取景范围，再松手。</strong>
    </div>
    <button class="shutter-button ${state.ichonShot ? "is-complete" : ""}" id="shutter-button" type="button">
      <span class="shutter-ring"><i></i></span>
      <strong>${state.ichonShot ? "SUNSET SAVED" : "HOLD TO SHOOT"}</strong>
    </button>
    <p class="task-hint ${state.ichonShot ? "is-done" : ""}" id="ichon-hint">
      ${state.ichonShot ? "落日已经收好。DAY 1 最后一张照片完成。" : "按住快门，不要急着放开。"}
    </p>
    </div>
    
  `;
}

function bindPlace() {
  const place = placeById(state.activePlace) || PLACES[0];
  const collect = document.querySelector("#place-collect");
  if (!collect) return;

  const refresh = () => {
    const ready = placeTaskComplete(place.id);
    collect.classList.toggle("is-ready", ready);
    collect.disabled = !ready && !state.visited.includes(place.id);
  };

  refresh();

  document.querySelectorAll("[data-meal]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedMeals[place.id] = button.dataset.meal;
      saveState();
      render({ animate: false });
    });
  });

  if (place.id === "daesung") {
    bindDaesungViewfinder(refresh);
  }

  if (place.id === "jikwha") {
    document.querySelector("#grill-button")?.addEventListener("click", () => {
      if (state.jikwhaFlips >= 3) return;
      state.jikwhaFlips += 1;
      saveState();
      const button = document.querySelector("#grill-button");
      button?.classList.add("is-flipping");
      window.setTimeout(() => render({ animate: false }), 320);
    });
  }

  if (place.id === "ichon") {
    bindShutter(refresh);
  }

  if (place.id === "brooklyn") {
    bindBurger(refresh);
  }

  if (place.id === "stillnice") {
    document.querySelectorAll("[data-patch]").forEach((button) => {
      button.addEventListener("click", () => {
        state.patchDesign = button.dataset.patch;
        saveState();
        render({ animate: false });
      });
    });
  }

  if (place.id === "kspo") {
    document.querySelectorAll("[data-slogan]").forEach((button) => {
      button.addEventListener("click", () => {
        state.supportSlogan = button.dataset.slogan;
        saveState();
        render({ animate: false });
      });
    });
  }

  collect.addEventListener("click", () => collectPlace(place.id));
}

function placeTaskComplete(id) {
  if (state.visited.includes(id)) return true;
  if (id === "daesung") return Boolean(state.selectedMeals.daesung && state.daesungView);
  if (id === "yukhoe") return Boolean(state.selectedMeals.yukhoe);
  if (id === "jikwha") return state.jikwhaFlips >= 3;
  if (id === "ichon") return state.ichonShot;
  if (id === "brooklyn") return state.burgerStep >= 3;
  if (id === "stillnice") return Boolean(state.patchDesign);
  if (id === "kspo") return state.day2Choice === "stillnice" ? true : Boolean(state.supportSlogan);
  return true;
}

function bindDaesungViewfinder(refresh) {
  const viewfinder = document.querySelector("#viewfinder");
  const scene = viewfinder?.closest(".place-scene");
  const target = document.querySelector("#mv-target");
  if (!viewfinder || !scene || !target) return;

  const markFound = () => {
    state.daesungView = true;
    saveState();
    viewfinder.style.left = "50%";
    viewfinder.style.top = "56%";
    viewfinder.classList.add("is-targeted");
    document.querySelector("#daesung-hint")?.classList.add("is-done");
    if (document.querySelector("#daesung-hint")) {
      document.querySelector("#daesung-hint").textContent = "取景成功。这个角度很像记忆里的一帧。";
    }
    refresh();
  };

  target.addEventListener("click", markFound);
  target.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      markFound();
    }
  });

  viewfinder.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const rect = scene.getBoundingClientRect();
    const startLeft = viewfinder.offsetLeft;
    const startTop = viewfinder.offsetTop;
    const startX = event.clientX;
    const startY = event.clientY;
    viewfinder.setPointerCapture(event.pointerId);
    viewfinder.classList.add("is-moving");

    const onMove = (moveEvent) => {
      const nextLeft = Math.max(8, Math.min(rect.width - viewfinder.offsetWidth - 8, startLeft + moveEvent.clientX - startX));
      const nextTop = Math.max(8, Math.min(rect.height - viewfinder.offsetHeight - 8, startTop + moveEvent.clientY - startY));
      viewfinder.style.left = `${nextLeft}px`;
      viewfinder.style.top = `${nextTop}px`;
    };

    const onEnd = () => {
      viewfinder.removeEventListener("pointermove", onMove);
      viewfinder.removeEventListener("pointerup", onEnd);
      viewfinder.classList.remove("is-moving");
      const viewRect = viewfinder.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const distance = Math.hypot(
        viewRect.left + viewRect.width / 2 - (targetRect.left + targetRect.width / 2),
        viewRect.top + viewRect.height / 2 - (targetRect.top + targetRect.height / 2),
      );
      if (distance < 88) markFound();
    };

    viewfinder.addEventListener("pointermove", onMove);
    viewfinder.addEventListener("pointerup", onEnd);
  });

  if (state.daesungView) viewfinder.classList.add("is-targeted");
}

function bindShutter(refresh) {
  const button = document.querySelector("#shutter-button");
  const sun = document.querySelector("#sunset-sun");
  const progress = document.querySelector("#sunset-progress");
  const hint = document.querySelector("#ichon-hint");
  if (!button) return;

  let holding = false;
  let value = 0;
  let raf = 0;
  let start = 0;

  const update = (next) => {
    value = Math.max(0, Math.min(1, next));
    button.style.setProperty("--hold-progress", value);
    if (sun) sun.style.setProperty("--sun-progress", value);
    if (progress) progress.style.width = `${value * 100}%`;
    button.classList.toggle("is-in-range", value >= 0.67);
    if (hint && !state.ichonShot) {
      hint.textContent =
        value >= 0.67 ? "太阳进入画面了。就是现在，松手。" : "按住快门，不要急着放开。";
    }
  };

  const animate = (time) => {
    if (!holding) return;
    if (!start) start = time;
    update((time - start) / 1900);
    if (value < 1) raf = requestAnimationFrame(animate);
  };

  const release = () => {
    if (!holding) return;
    holding = false;
    cancelAnimationFrame(raf);
    if (value >= 0.67) {
      state.ichonShot = true;
      saveState();
      button.classList.add("is-complete");
      button.innerHTML = '<span class="shutter-ring"><i></i></span><strong>SUNSET SAVED</strong>';
      if (hint) {
        hint.textContent = "落日已经收好。DAY 1 最后一张照片完成。";
        hint.classList.add("is-done");
      }
      refresh();
    } else {
      value = 0;
      start = 0;
      update(0);
    }
  };

  button.addEventListener("pointerdown", (event) => {
    if (state.ichonShot) return;
    event.preventDefault();
    holding = true;
    start = 0;
    button.setPointerCapture(event.pointerId);
    raf = requestAnimationFrame(animate);
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("keydown", (event) => {
    if ((event.key === " " || event.key === "Enter") && !state.ichonShot) {
      event.preventDefault();
      holding = true;
      start = 0;
      raf = requestAnimationFrame(animate);
    }
  });
  button.addEventListener("keyup", (event) => {
    if (event.key === " " || event.key === "Enter") release();
  });

  if (state.ichonShot) update(1);
}

function collectPlace(id) {
  if (!state.visited.includes(id)) state.visited.push(id);
  saveState();

  const layer = document.querySelector("#place-stamp-layer");
  layer?.classList.add("is-stamping");

  window.setTimeout(() => {
    if (id === "ichon" && dayVisited(1)) {
      state.journalDay = 1;
      go("journal");
      return;
    }

    if (id === "brooklyn" && !hasDay2Choice()) {
      go("choice");
      return;
    }

    if (id === "stillnice") {
      state.day2Choice = "stillnice";
      saveState();
      go("map");
      return;
    }

    if (id === "kspo") {
      go("concertGate");
      return;
    }

    go("map");
  }, 780);
}

/* -------------------------------------------------------------------------- */
/* Day 2 lunch + route choice                                                 */
/* -------------------------------------------------------------------------- */

function placeBrooklyn(place, visited) {
  const step = state.burgerStep;
  const steps = ["BUN", "PATTY", "SAUCE"];
  return `
    <div class="place-scene place-scene--burger">
      <div class="burger-art ${step >= 3 ? "is-built" : ""}">
        <span class="burger-layer burger-bun-top ${step >= 1 ? "is-visible" : ""}"></span>
        <span class="burger-layer burger-lettuce ${step >= 1 ? "is-visible" : ""}"></span>
        <span class="burger-layer burger-patty ${step >= 2 ? "is-visible" : ""}"></span>
        <span class="burger-layer burger-cheese ${step >= 2 ? "is-visible" : ""}"></span>
        <span class="burger-layer burger-bun-bottom ${step >= 3 ? "is-visible" : "is-always"}"></span>
        <span class="burger-pick"></span>
      </div>
      <span class="burger-stamp">BROOKLYN<br /><strong>THE BURGER<br />JOINT</strong></span>
      <span class="burger-counter">GAROSU-GIL · 13:05</span>
    </div>
<div class="place-task">
    <div class="task-heading">
      <span>02 / STACK IT</span>
      <strong>按顺序叠好：面包、肉饼、酱。</strong>
    </div>
    <div class="stack-controls">
      ${steps
        .map(
          (stepName, index) => `
            <button
              class="stack-chip ${index < step ? "is-done" : ""}"
              type="button"
              data-burger-step="${index + 1}"
            >
              <span>${index + 1}</span>${stepName}
            </button>
          `,
        )
        .join("")}
    </div>
    <p class="task-hint ${step >= 3 ? "is-done" : ""}" id="burger-hint">
      ${step >= 3 ? "刚刚好。纸袋和收据也要一起留下。" : "如果顺序不对，汉堡会轻轻晃一下。"}
    </p>
    </div>
    
  `;
}

function bindBurger(refresh) {
  document.querySelectorAll("[data-burger-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = Number(button.dataset.burgerStep);
      if (next === state.burgerStep + 1) {
        state.burgerStep = next;
        saveState();
        render({ animate: false });
      } else {
        button.classList.add("is-wrong");
        document.querySelector("#burger-hint").textContent = "先完成前一层，再继续往上叠。";
        window.setTimeout(() => button.classList.remove("is-wrong"), 380);
      }
    });
  });
  refresh();
}

function placeStillNice(place, visited) {
  const patches = [
    { id: "sunset", label: "SUNSET", color: "#ff6c3b" },
    { id: "trace", label: "TRACE", color: "#2f57e8" },
    { id: "seoul", label: "SEOUL", color: "#b5e43d" },
  ];
  return `
    <div class="place-scene place-scene--vintage">
      <div class="clothing-rack">
        <span class="hanger hanger--one"></span>
        <span class="hanger hanger--two"></span>
        <span class="hanger hanger--three"></span>
        <span class="vintage-tee vintage-tee--one"></span>
        <span class="vintage-tee vintage-tee--two"></span>
        <span class="vintage-tee vintage-tee--three"></span>
      </div>
      <span class="vintage-label">STILL NICE<br /><small>GANGNAM · SEOUL</small></span>
    </div>
<div class="place-task">
    <div class="task-heading">
      <span>03 / PICK A PATCH</span>
      <strong>挑一枚布贴，缝在回程的帆布包上。</strong>
    </div>
    <div class="patch-options">
      ${patches
        .map(
          (patch) => `
            <button
              class="patch-option ${state.patchDesign === patch.id ? "is-selected" : ""}"
              type="button"
              data-patch="${patch.id}"
              style="--patch-color:${patch.color}"
            >
              <span>${patch.label}</span>
            </button>
          `,
        )
        .join("")}
    </div>
    <p class="task-hint ${state.patchDesign ? "is-done" : ""}">
      ${state.patchDesign ? "布贴选好了。它会在最后的桌面上出现。" : "选一枚最像这趟旅行的颜色。"}
    </p>
    </div>
    
  `;
}

function renderChoice() {
  return `
    <main class="screen choice-screen">
      <header class="flow-head">
        <button class="icon-button" data-go="map" aria-label="返回路线">${icon("back")}</button>
        ${brandMark()}
        <span class="flow-count">DAY 2 / 13:40</span>
      </header>
      <section class="choice-intro window-card" data-chrome="DAY 2 · 出发前">
        <span class="eyebrow">ONE AFTERNOON, TWO TRACES</span>
        <h1>下午只有一个。<br /><em>你想怎么度过？</em></h1>
      </section>
      <section class="choice-grid">
        <button class="choice-panel choice-panel--still" type="button" data-choice="stillnice">
          <span class="choice-number">A</span>
          <div class="choice-illustration window-card">
            <span class="choice-rack"></span>
            <span class="choice-tee"></span>
            <span class="choice-patch">S</span>
          </div>
          <span class="choice-kicker">STILL NICE</span>
          <strong>慢慢逛古着店</strong>
          <p>挑一枚旧布贴，在开场前把江南的下午留久一点。</p>
          <span class="choice-reward">获得：Still Nice 布贴</span>
        </button>
        <button class="choice-panel choice-panel--kspo" type="button" data-choice="kspo">
          <span class="choice-number">B</span>
          <div class="choice-illustration">
            <span class="choice-stage-light"></span>
            <span class="choice-crowd"></span>
            <span class="choice-banner">LIGHT<br />TRACE</span>
          </div>
          <span class="choice-kicker">KSPO DOME</span>
          <strong>提前去场馆外</strong>
          <p>领一条应援手幅，听场外试音，让期待再早一点发生。</p>
          <span class="choice-reward">获得：场外应援手幅</span>
        </button>
      </section>
      <footer class="choice-footer">
        <span>选择不会影响演出，只会改变最后留在桌面上的那一件。</span>
      </footer>
    </main>
  `;
}

function bindChoice() {
  document.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      state.day2Choice = button.dataset.choice;
      saveState();
      if (state.day2Choice === "stillnice") {
        state.activePlace = "stillnice";
        go("place");
      } else {
        state.activePlace = "kspo";
        go("place");
      }
    });
  });
}

function placeKspo(place, visited) {
  const slogans = [
    { id: "trace", text: "WE FOLLOW THE LIGHT", color: "#2f57e8" },
    { id: "always", text: "CORTIS, ALWAYS", color: "#b5e43d" },
    { id: "tonight", text: "TONIGHT WE TRACE", color: "#ff6c3b" },
  ];
  const supportRoute = state.day2Choice === "kspo";
  return `
    <div class="place-scene place-scene--kspo">
      <div class="kspo-dome">
        <span class="dome-grid"></span>
        <span class="dome-title">KSPO<br /><strong>DOME</strong></span>
        <span class="dome-time">18:06<br /><small>DOOR 12</small></span>
      </div>
      <div class="kspo-crowd">
        ${Array.from({ length: 18 }, (_, index) => `<i style="--i:${index}"></i>`).join("")}
      </div>
      <span class="kspo-queue">입장 대기 · ENTRANCE QUEUE</span>
    </div>
<div class="place-task">
    <div class="task-heading">
      <span>04 / ${supportRoute ? "OUTSIDE SUPPORT" : "CONCERT NIGHT"}</span>
      <strong>${supportRoute ? "选一句今天想举起来的话。" : "天已经暗了。带上应援棒，走进场馆。"}</strong>
    </div>
    ${
      supportRoute
        ? `
          <div class="slogan-options">
            ${slogans
              .map(
                (slogan) => `
                  <button
                    class="slogan-option ${state.supportSlogan === slogan.id ? "is-selected" : ""}"
                    type="button"
                    data-slogan="${slogan.id}"
                    style="--slogan-color:${slogan.color}"
                  >
                    <span>${slogan.text}</span>
                  </button>
                `,
              )
              .join("")}
          </div>
        `
        : `
          <div class="concert-pass">
            <img src="assets/logos/mark-cream.png" alt="" />
            <span>
              <small>CORTIS TOUR</small>
              <strong>LIGHT TRACE IN SEOUL</strong>
              <em>10 APR 2027 · 18:30</em>
            </span>
          </div>
        `
    }
    <p class="task-hint ${placeTaskComplete("kspo") ? "is-done" : ""}">
      ${placeTaskComplete("kspo") ? "准备入场的提示灯已经亮起。" : supportRoute ? "手幅会留到最后一天的桌面上。" : "点击盖章，进入今晚。"}
    </p>
    </div>
    
  `;
}

