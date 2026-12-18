/* -------------------------------------------------------------------------- */
/* Screens Concert                                                           */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* OAKBERRY                                                                   */
/* -------------------------------------------------------------------------- */

function renderOakberry() {
  const bowl = ACAI_BOWLS.find((item) => item.id === state.acaiBowl);
  const layers = bowl ? bowl.layers.slice(0, state.acaiLayers) : [];
  const card = state.acaiCard ? getAcaiCardData(state.acaiCard) : null;
  return `
    <main class="screen oak-screen">
      <header class="flow-head flow-head--light">
        <button class="icon-button" data-go="map" aria-label="返回路线">${icon("back")}</button>
        ${brandMark("brand-lockup--light")}
        <span class="flow-count">DAY 2 / OAKBERRY</span>
      </header>

      <section class="oak-layout">
        <div class="oak-photo-card window-card" data-chrome="OAKBERRY · 明洞">
          <img src="assets/oakberry/storefront.webp" alt="OAKBERRY 明洞店联名橱窗" />
          <span class="oak-photo-label">MYEONGDONG<br />10 APR 2027</span>
          <span class="oak-collab">OAKBERRY × CORTIS</span>
        </div>

        <div class="oak-workspace window-card" data-chrome="ACAO BUILDER · 一层一层">
          <div class="oak-heading">
            <span class="eyebrow">ACAI STOP / 01</span>
            <h1>${state.acaiBowl ? "一层一层，<em>装进杯子里。</em>" : "今天选哪一碗？"}</h1>
            <p>${state.acaiBowl ? `${bowl.name} / ${bowl.ingredients.join(" · ")}` : "先选 CORTIS 联名菜单，再慢慢加料。"}</p>
          </div>

          ${
            !state.acaiBowl
              ? `
                <div class="acai-menu">
                  ${ACAI_BOWLS.map(
                    (item) => `
                      <button class="acai-bowl-card" type="button" data-bowl="${item.id}" style="--bowl:${item.color}">
                        <span class="acai-mini-cup">
                          ${item.layers.map((layer) => `<i style="--layer:${layer}"></i>`).join("")}
                        </span>
                        <strong>${item.name}</strong>
                        <small>${item.ingredients.join(" / ")}</small>
                        <span class="acai-select">SELECT ${icon("arrow")}</span>
                      </button>
                    `,
                  ).join("")}
                </div>
              `
              : `
                <div class="acai-build">
                  <div class="acai-cup">
                    <span class="acai-cup-lid"></span>
                    <div class="acai-cup-layers">
                      ${layers.map((layer, index) => `<i style="--layer:${layer};--i:${index}"></i>`).join("")}
                    </div>
                    <strong>OAK<br />BERRY</strong>
                    <small>${bowl.name}</small>
                  </div>
                  <div class="acai-build-copy">
                    <span class="eyebrow">LAYER ${Math.min(state.acaiLayers + 1, 4)} / 4</span>
                    <h2>${state.acaiLayers >= 4 ? "杯子装满了。" : "加一层今天的心情。"}</h2>
                    <p>${state.acaiLayers >= 4 ? "接下来，撕开随杯附送的 CONCEPT GIFT。" : bowl.ingredients[Math.min(state.acaiLayers, bowl.ingredients.length - 1)]}</p>
                    <button class="primary-button" id="add-acai-layer" type="button" ${state.acaiLayers >= 4 ? "disabled" : ""}>
                      ${state.acaiLayers >= 4 ? "已完成" : "加入这一层"} ${icon("arrow")}
                    </button>
                  </div>
                </div>
              `
          }
        </div>

        <aside class="acai-gift-panel ${state.acaiLayers >= 4 ? "is-ready" : ""}">
          <span>WITH EVERY COLLAB CUP</span>
          <div class="gift-envelope ${state.acaiOpened ? "is-open" : ""}" id="gift-envelope">
            <img src="assets/logos/mark-black.png" alt="" />
            <strong>CORTIS<br />GIFT</strong>
            <small>MYEONGDONG EXCLUSIVE</small>
          </div>
          ${
            state.acaiLayers >= 4
              ? state.acaiOpened && card
                ? `
                  <div class="acai-card-reveal holo-card" data-holo-card>
                    <div class="holo-card__rotor" data-holo-rotor>
                      <div class="holo-card__face">
                        <img data-holo-image src="${card.image}" alt="${card.label}" draggable="false" />
                        <canvas data-holo-canvas aria-hidden="true"></canvas>
                      </div>
                    </div>
                    <div class="acai-card-reveal__text">
                      <strong>${card.label}</strong>
                      <span>PHOTOCARD GET!</span>
                    </div>
                  </div>
                  <button class="primary-button" id="acai-collect" type="button">
                    把卡片和杯套带走 ${icon("arrow")}
                  </button>
                `
                : `
                  <button class="gift-open-button" id="open-gift" type="button">
                    撕开礼物封套 ${icon("arrow")}
                  </button>
                `
              : `<p>加满上面的 ACAI，杯套旁边会附一份联名礼物。</p>`
          }
        </aside>
      </section>

      <footer class="flow-footer flow-footer--light">
        <span>OAKBERRY MYEONGDONG / 서울 중구 명동길 62</span>
        <span>BANANA · BLUEBERRY · STRAWBERRY · GRANOLA</span>
      </footer>
    </main>
  `;
}

function bindOakberry() {
  document.querySelectorAll("[data-bowl]").forEach((button) => {
    button.addEventListener("click", () => {
      state.acaiBowl = button.dataset.bowl;
      state.acaiLayers = 0;
      state.acaiOpened = false;
      state.acaiCard = null;
      saveState();
      render({ animate: false });
    });
  });

  document.querySelector("#add-acai-layer")?.addEventListener("click", () => {
    if (state.acaiLayers >= 4) return;
    state.acaiLayers += 1;
    saveState();
    render({ animate: false });
  });

  document.querySelector("#open-gift")?.addEventListener("click", () => {
    const gift = document.querySelector("#gift-envelope");
    gift?.classList.add("is-tearing");
    window.setTimeout(() => {
      state.acaiOpened = true;
      state.acaiCard = rollAcaiCard();
      saveState();
      render({ animate: false });
    }, 520);
  });

  // The photocard gets a real holographic foil.
  const holoCard = document.querySelector("[data-holo-card]");
  if (holoCard) {
    mountHoloCard(holoCard, {
      image: holoCard.querySelector("[data-holo-image]")?.getAttribute("src"),
      preset: "bursts",
      intensity: 0.9,
      scale: 1,
      edgeSparkle: 0.9,
      frame: 5,
      glare: 0.55,
      radius: 14,
      tiltMax: 14,
      hoverScale: 1.05,
      idle: true,
      foilColor: "#e6ecf4",
    });
  }

  document.querySelector("#acai-collect")?.addEventListener("click", () => {
    if (!state.visited.includes("oakberry")) state.visited.push("oakberry");
    saveState();
    go("map");
    showToast("OAKBERRY 杯套与随机小卡已收进手账。");
  });
}

function rollAcaiCard() {
  if (state.members.length === 5 && Math.random() > 0.45) {
    return { type: "group", id: "group" };
  }
  const available = state.members.length ? state.members : MEMBERS.map((member) => member.id);
  return {
    type: "member",
    id: available[Math.floor(Math.random() * available.length)],
  };
}

function getAcaiCardData(card) {
  if (card.type === "group") {
    return {
      image: "assets/group/group-2.webp",
      label: "CORTIS GROUP CARD",
    };
  }
  const member = memberById(card.id) || MEMBERS[0];
  return {
    image: member.alternate,
    label: `${member.name} PHOTOCARD`,
    member,
  };
}

/* -------------------------------------------------------------------------- */
/* Concert gate + lightstick                                                  */
/* -------------------------------------------------------------------------- */

function renderConcertGate() {
  return `
    <main class="screen concert-gate">
      <img class="concert-gate-bg" src="assets/stage/cortis stage1.webp" alt="演唱会舞台" />
      <div class="concert-gate-shade"></div>
      <header class="concert-gate-head">
        ${brandMark("brand-lockup--light")}
        <span>SEOUL · KSPO DOME</span>
      </header>
      <div class="gate-time">18:24</div>
      <section class="gate-ticket" id="gate-ticket">
        <div class="tear-ticket" id="gate-tear">
          <div class="tear-ticket__body" data-tear-body>
            <div class="gate-ticket-main">
              <img src="assets/logos/mark-cream.png" alt="" />
              <span>CORTIS TOUR</span>
              <h1>LIGHT TRACE</h1>
              <strong>IN SEOUL</strong>
              <div>
                <span>SAT 10 APR 2027</span>
                <span>18:30</span>
                <span>FLOOR A</span>
              </div>
            </div>
            <svg class="tear-ticket__edge" viewBox="0 0 460 250" aria-hidden="true">
              <path data-tear-body-edge></path>
            </svg>
          </div>
          <svg class="tear-ticket__fibres" viewBox="0 0 460 250" aria-hidden="true" data-tear-fibres></svg>
          <button
            class="tear-ticket__stub"
            type="button"
            data-tear-stub
            aria-label="撕下 ADMIT ONE 存根入场"
          >
            <span class="tear-ticket__stub-paper" data-tear-stub-paper></span>
            <span class="tear-ticket__stub-text">ADMIT<br />ONE</span>
            <span class="tear-ticket__stub-hint">拖动撕下</span>
          </button>
        </div>
      </section>
      <p class="gate-note">灯暗下来之前，先听一听整座场馆的呼吸。</p>
      <button class="enter-concert-button" id="enter-concert" type="button">
        <span>18:30</span>
        <strong>入场</strong>
        ${icon("arrow")}
      </button>
      <span class="gate-door">GATE 12 / CORTIS BALL & LIGHT STICK CHECK</span>
    </main>
  `;
}

function bindConcertGate() {
  const enter = document.querySelector("#enter-concert");
  const ticket = document.querySelector("#gate-ticket");
  if (!enter) return;

  // The stub has to be torn off before the door opens.
  enter.classList.add("is-locked");
  enter.setAttribute("aria-disabled", "true");

  const tear = mountTearTicket(document.querySelector("#gate-tear"), {
    width: 460,
    height: 250,
    stubSize: 118,
    radius: 16,
    holes: 9,
    holeSize: 6,
    notch: 3,
    roughness: 0,
    tearAngle: 30,
    stretch: 30,
    resistance: 0.45,
    rotate: 4,
    onTear: () => {
      enter.classList.remove("is-locked");
      enter.removeAttribute("aria-disabled");
      enter.focus({ preventScroll: true });
      showToast("存根撕下了，闸口为你打开");
    },
  });

  enter?.addEventListener("click", () => {
    if (enter.classList.contains("is-locked")) {
      showToast("先撕下 ADMIT ONE 存根");
      return;
    }
    startAmbience();
    go("concert");
  });

  // Enter or Space on the stub tears it without a drag.
  document.querySelector("#gate-tear [data-tear-stub]")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    tear?.tear();
  });
}

function crowdLightsMarkup() {
  return Array.from({ length: 34 }, (_, index) => {
    const x = 4 + ((index * 37) % 91);
    const y = 8 + ((index * 53) % 75);
    const delay = (index % 11) * 0.08;
    return `<i style="--x:${x}%;--y:${y}%;--delay:${delay}s"></i>`;
  }).join("");
}

function renderConcert() {
  const color = LIGHT_COLORS[state.lightColor] || LIGHT_COLORS[0];
  const mode = LIGHT_MODES[state.lightMode] || "breathe";
  const syncCount = Math.min(2, state.concertSync || 0);
  return `
    <main class="screen concert-screen">
      <img class="concert-bg" src="assets/stage/cortis  stage2.webp" alt="CORTIS 演唱会舞台" />
      <div class="concert-vignette"></div>
      <header class="concert-head">
        ${brandMark("brand-lockup--light")}
        <span>LIGHT TRACE / SEOUL / 18:30</span>
        <button class="sound-button" id="sound-button" type="button">${icon("sound")} SOUND ON</button>
      </header>
      <div class="concert-crowd" id="concert-crowd" data-mode="${mode}" style="--stick-color:${color.color}">
        ${crowdLightsMarkup()}
      </div>
      <div class="stage-copy">
        <span>DAY 02 / MOMENT 01</span>
        <h1>MAKE THE<br /><em>LIGHT MOVE.</em></h1>
      </div>
      <section class="lightstick-zone window-card" data-chrome="LIGHTSTICK · 应援棒" aria-label="互动应援棒">
        <div class="lightstick" id="lightstick" data-mode="${mode}" style="--stick-color:${color.color};--stick-glow:${color.color}99">
          <span class="lightstick-halo"></span>
          <span class="lightstick-color-core"></span>
          <img class="lightstick-photo" src="assets/products/lightstick-concert.png" alt="" draggable="false" />
          <div class="lightstick-tube" id="lightstick-tube" role="slider" tabindex="0" aria-label="左右滑动切换颜色" aria-valuemin="0" aria-valuemax="${LIGHT_COLORS.length - 1}" aria-valuenow="${state.lightColor}">
            <span class="lightstick-tube-inner"></span>
            <span class="swipe-hint">← SWIPE →</span>
          </div>
          <span class="lightstick-base-light"></span>
        </div>
        <div class="light-controls window-card" data-chrome="SYNC WITH THE CROWD">
          <span class="control-label">MY LIGHT</span>
          <strong>${color.name}</strong>
          <div class="light-color-row">
            ${LIGHT_COLORS.map(
              (item, index) => `
                <button
                  type="button"
                  class="light-color ${state.lightColor === index ? "is-active" : ""}"
                  data-light-color="${index}"
                  style="--color:${item.color}"
                  aria-label="${item.name}"
                ></button>
              `,
            ).join("")}
          </div>
          <button class="mode-button" id="mode-button" type="button">
            <span>MODE</span>
            <strong>${LIGHT_MODE_LABELS[mode]}</strong>
            <i>${icon("rotate")}</i>
          </button>
          <span class="sync-label" id="sync-label">同步感 ${syncCount} / 2</span>
        </div>
      </section>
      <button class="record-moment-button ${syncCount >= 2 ? "is-ready" : ""}" id="record-moment" type="button">
        <span>REC</span>
        <strong>记住这一刻</strong>
        ${icon("arrow")}
      </button>
      <footer class="concert-footer">
        <span>TAP THE BASE → CHANGE MODE</span>
        <span>SWIPE THE TUBE → CHANGE COLOR</span>
      </footer>
    </main>
  `;
}

function bindConcert() {
  const stick = document.querySelector("#lightstick");
  const tube = document.querySelector("#lightstick-tube");
  const crowd = document.querySelector("#concert-crowd");
  const syncLabel = document.querySelector("#sync-label");
  const recordButton = document.querySelector("#record-moment");

  const sync = () => {
    state.concertSync = Math.min(2, (state.concertSync || 0) + 1);
    saveState();
    if (syncLabel) syncLabel.textContent = `同步感 ${state.concertSync} / 2`;
    document.querySelector(".lightstick-zone")?.classList.remove("is-syncing");
    window.requestAnimationFrame(() => {
      document.querySelector(".lightstick-zone")?.classList.add("is-syncing");
    });
    if (state.concertSync >= 2) {
      recordButton?.classList.add("is-ready");
    }
  };

  const apply = (animateCrowd = true) => {
    const color = LIGHT_COLORS[state.lightColor];
    const mode = LIGHT_MODES[state.lightMode];
    stick.style.setProperty("--stick-color", color.color);
    stick.style.setProperty("--stick-glow", `${color.color}99`);
    stick.dataset.mode = mode;
    crowd.style.setProperty("--stick-color", color.color);
    crowd.dataset.mode = mode;
    tube.setAttribute("aria-valuenow", String(state.lightColor));
    document.querySelectorAll("[data-light-color]").forEach((button, index) => {
      button.classList.toggle("is-active", index === state.lightColor);
    });
    const modeLabel = document.querySelector("#mode-button strong");
    if (modeLabel) modeLabel.textContent = LIGHT_MODE_LABELS[mode];
    if (animateCrowd) {
      crowd.classList.remove("is-colored");
      window.requestAnimationFrame(() => crowd.classList.add("is-colored"));
    }
    saveState();
    sync();
  };

  document.querySelector("#mode-button")?.addEventListener("click", () => {
    state.lightMode = (state.lightMode + 1) % LIGHT_MODES.length;
    apply();
  });

  document.querySelectorAll("[data-light-color]").forEach((button) => {
    button.addEventListener("click", () => {
      state.lightColor = Number(button.dataset.lightColor);
      apply();
    });
  });

  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0;
  let dragging = false;
  let changedDuringDrag = false;

  tube?.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging = true;
    changedDuringDrag = false;
    startX = event.clientX;
    startY = event.clientY;
    lastX = event.clientX;
    lastTime = performance.now();
    velocity = 0;
    tube.setPointerCapture(event.pointerId);
    stick.classList.add("is-held");
  });

  tube?.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const now = performance.now();
    const dx = event.clientX - lastX;
    const dt = Math.max(16, now - lastTime);
    velocity = dx / dt;
    lastX = event.clientX;
    lastTime = now;

    const rotation = Math.max(-14, Math.min(14, (event.clientX - startX) / 13));
    stick.style.setProperty("--tilt", `${rotation}deg`);

    if (Math.abs(event.clientX - startX) > 58 && !changedDuringDrag) {
      changedDuringDrag = true;
      state.lightColor = (state.lightColor + (dx > 0 ? 1 : -1) + LIGHT_COLORS.length) % LIGHT_COLORS.length;
      apply();
    }
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    stick.classList.remove("is-held");
    stick.style.setProperty("--tilt", "0deg");
    if (Math.abs(velocity) > 0.65) {
      state.lightColor = (state.lightColor + 2 + LIGHT_COLORS.length) % LIGHT_COLORS.length;
      stick.classList.add("is-flung");
      window.setTimeout(() => stick.classList.remove("is-flung"), 480);
      apply();
    }
  };

  tube?.addEventListener("pointerup", endDrag);
  tube?.addEventListener("pointercancel", endDrag);
  tube?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      state.lightColor =
        (state.lightColor + (event.key === "ArrowRight" ? 1 : -1) + LIGHT_COLORS.length) %
        LIGHT_COLORS.length;
      apply();
    }
  });

  stick?.addEventListener("click", (event) => {
    if (event.target.closest("#lightstick-tube")) return;
    state.lightMode = (state.lightMode + 1) % LIGHT_MODES.length;
    apply();
  });

  document.querySelector("#sound-button")?.addEventListener("click", (event) => {
    const button = event.currentTarget;
    if (ambientAudio?.playing) {
      stopAmbience();
      button.innerHTML = `${icon("sound")} SOUND OFF`;
    } else {
      startAmbience();
      button.innerHTML = `${icon("sound")} SOUND ON`;
    }
  });

  // The label must always reflect what is actually playing. Leaving the
  // concert (e.g. for the moment screen) stops the ambience, so on the way
  // back the button would otherwise still claim "SOUND ON".
  const soundButton = document.querySelector("#sound-button");
  if (soundButton) {
    soundButton.innerHTML = `${icon("sound")} ${ambientAudio?.playing ? "SOUND ON" : "SOUND OFF"}`;
  }

  recordButton?.addEventListener("click", () => {
    if ((state.concertSync || 0) < 2) {
      recordButton.classList.add("needs-sync");
      window.setTimeout(() => recordButton.classList.remove("needs-sync"), 440);
      showToast("先切换一次颜色或模式，让应援棒与全场同步。");
      return;
    }
    stopAmbience();
    go("moment");
  });
}

function startAmbience() {
  if (ambientAudio?.playing) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 1.2);
    master.connect(ctx.destination);

    const pad = ctx.createOscillator();
    const padGain = ctx.createGain();
    pad.type = "sine";
    pad.frequency.value = 82;
    padGain.gain.value = 0.07;
    pad.connect(padGain).connect(master);
    pad.start();

    const pulse = ctx.createOscillator();
    const pulseGain = ctx.createGain();
    pulse.type = "triangle";
    pulse.frequency.value = 164;
    pulseGain.gain.value = 0.025;
    pulse.connect(pulseGain).connect(master);
    pulse.start();

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 1.7;
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(pulseGain.gain);
    lfo.start();

    ambientAudio = { ctx, master, pad, pulse, lfo, playing: true };
    ctx.resume();
  } catch {
    ambientAudio = null;
  }
}

function stopAmbience() {
  if (!ambientAudio?.playing) return;
  const { ctx, master, pad, pulse, lfo } = ambientAudio;
  try {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    window.setTimeout(() => {
      pad.stop();
      pulse.stop();
      lfo.stop();
      ctx.close();
    }, 420);
  } catch {
    // Audio is a garnish; the visual experience remains complete without it.
  }
  ambientAudio = null;
}

function renderMoment() {
  const frame = STAGE_FRAMES[state.momentFrame] || STAGE_FRAMES[0];
  return `
    <main class="screen moment-screen">
      <header class="flow-head flow-head--light">
        <button class="icon-button" id="moment-back" aria-label="返回演唱会">${icon("back")}</button>
        ${brandMark("brand-lockup--light")}
        <span class="flow-count">ENCORE / MEMORY</span>
      </header>
      <section class="moment-layout">
        <div class="moment-frame window-card" data-chrome="ONE FRAME · 记住这一刻">
          <img id="moment-image" src="${frame}" alt="选择一张演唱会照片" />
          <span class="moment-rec">● LIVE MEMORY</span>
          <span class="moment-frame-count" id="moment-frame-count">FRAME 0${state.momentFrame + 1}</span>
          <span class="moment-bracket moment-bracket--one"></span>
          <span class="moment-bracket moment-bracket--two"></span>
          <span class="moment-bracket moment-bracket--three"></span>
          <span class="moment-bracket moment-bracket--four"></span>
        </div>
        <div class="moment-copy window-card" data-chrome="FILM · 这一卷胶片">
          <span class="eyebrow">KEEP ONE FRAME</span>
          <h1>最后留下的，<br /><em>会是哪一秒？</em></h1>
          <p>左右拖动这卷胶片，挑一帧放进手账。不需要拍得完美，只要记住那一秒。</p>

          <div class="moment-film-head">
            <span>CONTACT SHEET / 35MM</span>
            <strong id="range-label">0${state.momentFrame + 1} <small>/ 0${STAGE_FRAMES.length}</small></strong>
          </div>
          <div
            class="moment-film-gallery"
            id="moment-film"
            role="slider"
            tabindex="0"
            aria-label="拖动选择演唱会照片"
            aria-valuemin="0"
            aria-valuemax="${STAGE_FRAMES.length - 1}"
            aria-valuenow="${state.momentFrame}"
          >
            <div class="moment-film-track" id="moment-film-track">
              <span class="film-sprocket film-sprocket--top" aria-hidden="true"></span>
              <span class="film-sprocket film-sprocket--bottom" aria-hidden="true"></span>
              ${STAGE_FRAMES.map(
                (src, index) => `
                  <button
                    class="moment-film-frame ${index === state.momentFrame ? "is-active" : ""}"
                    type="button"
                    data-frame="${index}"
                    aria-label="选择第 ${index + 1} 帧"
                    aria-pressed="${index === state.momentFrame}"
                  >
                    <img src="${src}" alt="" draggable="false" />
                    <span><b>0${index + 1}</b><small>${index === 0 ? "OPEN" : index === STAGE_FRAMES.length - 1 ? "ENCORE" : "LIVE"}</small></span>
                  </button>
                `,
              ).join("")}
            </div>
          </div>
          <div class="moment-film-progress" aria-hidden="true">
            <i id="moment-film-progress" style="--film-progress:${(state.momentFrame + 1) / STAGE_FRAMES.length}"></i>
          </div>
          <div class="frame-dots" aria-hidden="true">
            ${STAGE_FRAMES.map(
              (_, index) => `<span class="${index === state.momentFrame ? "is-active" : ""}"></span>`,
            ).join("")}
          </div>
          <button class="shutter-capture" id="capture-moment" type="button">
            <span></span>
            <strong>按下快门</strong>
          </button>
        </div>
      </section>
    </main>
  `;
}

function bindMoment() {
  const gallery = document.querySelector("#moment-film");
  const image = document.querySelector("#moment-image");
  const count = document.querySelector("#moment-frame-count");
  const rangeLabel = document.querySelector("#range-label");
  const progress = document.querySelector("#moment-film-progress");
  const frames = [...document.querySelectorAll("[data-frame]")];

  const updateFrame = (value, shouldScroll = true) => {
    state.momentFrame = Number(value);
    image.src = STAGE_FRAMES[state.momentFrame];
    count.textContent = `FRAME 0${state.momentFrame + 1}`;
    rangeLabel.innerHTML = `0${state.momentFrame + 1} <small>/ 0${STAGE_FRAMES.length}</small>`;
    frames.forEach((button, index) => {
      const isActive = index === state.momentFrame;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    gallery?.setAttribute("aria-valuenow", String(state.momentFrame));
    progress?.style.setProperty("--film-progress", (state.momentFrame + 1) / STAGE_FRAMES.length);
    document.querySelectorAll(".frame-dots span").forEach((dot, index) => {
      dot.classList.toggle("is-active", index === state.momentFrame);
    });
    if (shouldScroll && frames[state.momentFrame]) {
      // scrollIntoView is missing in some embedded/older engines; the frame
      // is still selected, only the smooth scroll is skipped.
      frames[state.momentFrame].scrollIntoView?.({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
    saveState();
  };

  frames.forEach((button) => {
    button.addEventListener("click", (event) => {
      if (gallery?.dataset.dragged === "true") {
        event.preventDefault();
        return;
      }
      updateFrame(button.dataset.frame);
    });
  });

  gallery?.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = Math.max(0, Math.min(STAGE_FRAMES.length - 1, state.momentFrame + direction));
    updateFrame(next);
  });

  let dragging = false;
  let startX = 0;
  let startScroll = 0;
  let moved = false;

  gallery?.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startScroll = gallery.scrollLeft;
    gallery.dataset.dragged = "false";
    gallery.classList.add("is-dragging");
    gallery.setPointerCapture(event.pointerId);
  });

  gallery?.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - startX;
    if (Math.abs(dx) > 6) {
      moved = true;
      gallery.dataset.dragged = "true";
    }
    gallery.scrollLeft = startScroll - dx;
  });

  const endGalleryDrag = () => {
    if (!dragging) return;
    dragging = false;
    gallery.classList.remove("is-dragging");
    if (!moved || !frames.length) return;

    const galleryRect = gallery.getBoundingClientRect();
    const center = galleryRect.left + galleryRect.width / 2;
    let nearestIndex = state.momentFrame;
    let nearestDistance = Number.POSITIVE_INFINITY;
    frames.forEach((frame, index) => {
      const rect = frame.getBoundingClientRect();
      const distance = Math.abs(rect.left + rect.width / 2 - center);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });
    updateFrame(nearestIndex);
    window.setTimeout(() => {
      if (gallery) gallery.dataset.dragged = "false";
    }, 0);
  };

  gallery?.addEventListener("pointerup", endGalleryDrag);
  gallery?.addEventListener("pointercancel", endGalleryDrag);
  gallery?.addEventListener("wheel", (event) => {
    // A vertical wheel should scroll the page, not the film strip — unless
    // the strip can still move that way, in which case the horizontal
    // gesture is what the visitor asked for.
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

    const maxScroll = gallery.scrollWidth - gallery.clientWidth;
    if (maxScroll <= 0) return;

    const atStart = gallery.scrollLeft <= 0;
    const atEnd = gallery.scrollLeft >= maxScroll - 1;
    const goingDown = event.deltaY > 0;
    if ((goingDown && atEnd) || (!goingDown && atStart)) return;

    event.preventDefault();
    gallery.scrollLeft += event.deltaY;
  }, { passive: false });

  window.requestAnimationFrame(() => {
    if (frames[state.momentFrame]) {
      frames[state.momentFrame].scrollIntoView?.({ block: "nearest", inline: "center" });
    }
  });

  document.querySelector("#moment-back")?.addEventListener("click", () => go("concert"));

  document.querySelector("#capture-moment")?.addEventListener("click", () => {
    const frame = document.querySelector(".moment-frame");
    frame?.classList.add("is-flashing");
    state.momentSet = true;
    state.concertDone = true;
    state.journalDay = 2;
    saveState();
    window.setTimeout(() => go("journal"), 820);
  });
}

