/* -------------------------------------------------------------------------- */
/* Screens Departure                                                         */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Phone lock screen                                                          */
/* -------------------------------------------------------------------------- */

function renderLockscreen() {
  const photo = primaryPhoto();
  const mainMember = selectedMembers()[0];
  const note =
    state.members.length === 5
      ? "五个人都在这一页。今晚要一起去见他们。"
      : `${mainMember?.name || "CORTIS"} 的照片已经放进手账。首尔正在亮起来。`;
  return `
    <main class="screen lockscreen-scene">
      <div class="lock-ambient" aria-hidden="true">
        <span>SEOUL</span>
        <span>04.09</span>
      </div>
      <div class="lock-phone-wrap">
        <div class="lock-phone">
          <div class="phone-island"></div>
          <div class="lock-background">
            <img src="${photo}" alt="" />
            <span class="lock-shade"></span>
          </div>
          <div class="lock-status">
            <span>21:47</span>
            <span>5G &nbsp; 88%</span>
          </div>
          <div class="lock-time">
            <strong>21:47</strong>
            <span>4月9日 星期五</span>
          </div>
          <div class="lock-widget">
            <img src="assets/logos/mark-cream.png" alt="" />
            <span>
              <small>TRACE / SEOUL</small>
              <strong>明天 18:30 · KSPO DOME</strong>
            </span>
          </div>
          <div class="lock-notification">
            <img src="${photo}" alt="" />
            <span>
              <strong>手账已同步</strong>
              <small>${note}</small>
            </span>
          </div>
          <div class="lock-swipe" id="lock-swipe">
            <span class="swipe-line"></span>
            <strong>上滑进入首尔</strong>
          </div>
        </div>
        <div class="lock-side-note">
          <span>YOUR PHONE</span>
          <strong>TRACE</strong>
          <p>你选择的照片，会一直留在这里。</p>
        </div>
      </div>
    </main>
  `;
}

function bindLockscreen() {
  const lock = document.querySelector("#lock-swipe");
  let startY = 0;
  let moved = false;

  const enter = () => {
    document.querySelector(".lock-phone")?.classList.add("is-unlocking");
    window.setTimeout(() => go("departure"), 420);
  };

  lock?.addEventListener("pointerdown", (event) => {
    startY = event.clientY;
    lock.setPointerCapture(event.pointerId);
  });

  lock?.addEventListener("pointermove", (event) => {
    const distance = Math.min(0, event.clientY - startY);
    if (distance < -8) moved = true;
    lock.style.transform = `translateY(${distance}px)`;
  });

  lock?.addEventListener("pointerup", () => {
    if (moved) enter();
    else lock.style.transform = "";
  });

  lock?.addEventListener("click", (event) => {
    if (event.detail === 0) enter();
  });
}

/* -------------------------------------------------------------------------- */
/* Departure: wallet, gate, cabin, takeoff                                    */
/* -------------------------------------------------------------------------- */

function departureName() {
  return state.nickname ? escapeHtml(state.nickname).toUpperCase() : "MY TRACE";
}

function departureDock(active = "wallet") {
  const items = [
    ["wallet", "钱包", icon("wallet")],
    ["passport", "证件", icon("passport")],
    ["plane", "航班", icon("plane")],
  ];
  return `
    <div class="departure-dock" aria-label="旅行手机导航">
      ${items
        .map(
          ([id, label, glyph]) => `
            <span class="${active === id ? "is-active" : ""}">
              ${glyph}
              <small>${label}</small>
            </span>
          `,
        )
        .join("")}
    </div>
  `;
}

function departureChecklist() {
  const items = [
    ["passport", "护照已确认", state.passportOpen],
    ["boarding", "登机牌已撕下", state.boardingTorn],
    ["security", "安检已通过", state.boardingScanned],
  ];
  return `
    <div class="departure-checklist" aria-label="出发清单">
      ${items
        .map(
          ([id, label, done], index) => `
            <div
              class="departure-check ${done ? "is-done" : ""}"
              data-check="${id}"
              style="--check-index:${index}"
            >
              <span>${done ? icon("check") : String(index + 1).padStart(2, "0")}</span>
              <strong>${label}</strong>
              <small>${done ? "READY" : "WAITING"}</small>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function renderDepartureWallet() {
  const ready = state.passportOpen && state.boardingTorn;
  return `
    <section class="departure-layout departure-layout--wallet">
      <div class="departure-copy">
        <span class="eyebrow">09 APR 2027 · DEPARTURE DAY</span>
        <h1>先把这趟路，<br /><em>装进口袋里。</em></h1>
        <p>机票、护照和那张演唱会门票都在手机里。点亮物件，确认今天真的要去首尔。</p>
        <div class="departure-mini-route" aria-label="今日行程">
          <span>HOME</span><i></i><b>ICN</b><strong>SEOUL</strong>
        </div>
      </div>

      <div class="departure-phone-wrap">
        <span class="departure-phone-aura" aria-hidden="true"></span>
        <div class="departure-phone departure-3d" data-tilt data-tilt-z="-2">
          <div class="departure-phone-island"></div>
          <div class="departure-phone-screen">
            <div class="travel-status">
              <span>08:10</span>
              <span class="travel-island"></span>
              <span>${icon("signal")} 92%</span>
            </div>
            <div class="wallet-app">
              <header>
                <span>
                  <small>TRIP WALLET</small>
                  <strong>SEOUL / 0410</strong>
                </span>
                <img src="assets/logos/mark-black.png" alt="" />
              </header>

              <div class="wallet-flight">
                <span><small>FLIGHT</small><strong>LT 0410</strong></span>
                <span><small>FROM</small><strong>HOME</strong></span>
                <i>${icon("plane")}</i>
                <span><small>TO</small><strong>ICN</strong></span>
                <span><small>GATE</small><strong>24</strong></span>
              </div>

              <div class="wallet-stack">
                <button
                  class="travel-passport ${state.passportOpen ? "is-open" : ""}"
                  id="wallet-passport"
                  type="button"
                  aria-expanded="${state.passportOpen}"
                  aria-label="${state.passportOpen ? "收起护照" : "翻开护照"}"
                >
                  <span class="passport-art passport-art--front" aria-hidden="true">
                    <img src="assets/passport/passport-illustrated.webp" alt="" />
                  </span>
                  <span class="passport-art passport-art--open" aria-hidden="true">
                    <img
                      class="passport-travel-wallet"
                      src="assets/passport/travel-wallet-illustrated.webp"
                      alt=""
                    />
                    <span class="passport-tape">SEOUL / 0410</span>
                    <span class="passport-pocket-photo">
                      <img
                        src="${state.members.length === 5 ? "assets/group/group-2.webp" : selectedMembers()[0]?.photo || "assets/group/group-2.webp"}"
                        alt=""
                      />
                      <i>${state.members.length === 5 ? "CORTIS" : selectedMembers()[0]?.name || "TRACE"}</i>
                    </span>
                  </span>
                  <span class="passport-action-hint">${state.passportOpen ? "TAP TO CLOSE" : "TAP TO OPEN"}</span>
                </button>

                <button
                  class="wallet-boarding ${state.boardingTorn ? "is-torn" : ""}"
                  id="wallet-boarding"
                  type="button"
                  ${state.boardingTorn ? "disabled" : ""}
                >
                  <span class="boarding-main">
                    <img
                      class="boarding-art"
                      src="assets/travel/travel-boarding-pass.webp"
                      alt="登机牌 BOARDING PASS"
                    />
                    <span class="boarding-details">
                      <strong>HOME <i>${icon("plane")}</i> ICN</strong>
                      <span>
                        <b>${departureName()}</b>
                        <em>09 APR · 08:10</em>
                      </span>
                    </span>
                  </span>
                  <span class="boarding-stub">
                    <small>GATE</small><b>24</b><em>SEAT 17A</em>
                  </span>
                </button>
              </div>

              ${departureDock("wallet")}
            </div>
          </div>
        </div>
        <span class="departure-phone-shadow" aria-hidden="true"></span>
      </div>

      <aside class="departure-control-card">
        <span class="departure-stage-label">STEP 01 / PACK THE PHONE</span>
        ${departureChecklist()}
        <button class="primary-button departure-next" id="departure-next" type="button" ${ready ? "" : "disabled"}>
          ${ready ? "前往登机口" : "先确认护照和登机牌"} ${icon("arrow")}
        </button>
      </aside>
    </section>
  `;
}

function renderDepartureGate() {
  return `
    <section class="departure-layout departure-layout--gate">
      <div class="departure-copy">
        <span class="eyebrow">GATE 24 · SEOUL BOUND</span>
        <h1>把存根撕下，<br /><em>听见出发的声音。</em></h1>
        <p>扫码灯亮起以后，登机口就不再是一个地点，而是旅程真正开始的那一秒。</p>
        <div class="gate-flight-code">
          <span>LT</span><strong>0410</strong><small>BOARDING NOW</small>
        </div>
      </div>

      <div class="gate-scene">
        <div class="gate-light gate-light--one" aria-hidden="true"></div>
        <div class="gate-light gate-light--two" aria-hidden="true"></div>
        <span class="gate-sign">ICN <i>${icon("plane")}</i> BOARDING</span>
        <button
          class="gate-scanner ${state.boardingScanned ? "is-scanned" : ""}"
          id="scan-boarding"
          type="button"
          ${state.boardingScanned ? "disabled" : ""}
        >
          <span class="scanner-glass">
            <span class="gate-pass-mini departure-3d">
              <small>BOARDING PASS</small>
              <strong>HOME → ICN</strong>
              <b>17A</b>
              <i></i>
            </span>
            <span class="scanner-line"></span>
            <span class="scanner-result">${state.boardingScanned ? "APPROVED" : "PLACE PASS"}</span>
          </span>
          <span class="scanner-base">
            <i></i><i></i><i></i>
            <strong>${state.boardingScanned ? "CLEARED" : "SCAN"}</strong>
          </span>
        </button>
        <div class="gate-caption">
          <span>${state.boardingScanned ? "登机牌已核验" : "轻点扫描登机牌"}</span>
          <small>09 APR 2027 · 08:10</small>
        </div>
      </div>

      <aside class="departure-control-card">
        <span class="departure-stage-label">STEP 02 / BOARDING GATE</span>
        ${departureChecklist()}
        <button class="primary-button departure-next" id="departure-next" type="button" ${state.boardingScanned ? "" : "disabled"}>
          ${state.boardingScanned ? "登机，去找 17A" : "等待登机牌核验"} ${icon("arrow")}
        </button>
      </aside>
    </section>
  `;
}

function renderDepartureCabin() {
  return `
    <section class="departure-layout departure-layout--cabin">
      <div class="cabin-scene">
        <div class="cabin-window">
          <div class="cabin-sky">
            <span class="cabin-cloud cabin-cloud--one"></span>
            <span class="cabin-cloud cabin-cloud--two"></span>
            <span class="cabin-cloud cabin-cloud--three"></span>
          </div>
          <span class="cabin-wing">${icon("plane")}</span>
        </div>
        <div class="cabin-seat">
          <span>17A</span>
          <i></i>
        </div>
        <div class="cabin-tray">
          <div class="cabin-phone">
            <div class="cabin-phone-screen">
              <span class="cabin-time">08:46</span>
              <span class="cabin-mode-icon">${icon("plane")}</span>
              <strong>${state.airplaneMode ? "AIRPLANE MODE" : "READY FOR TAKEOFF"}</strong>
              <small>${state.airplaneMode ? "移动网络已关闭 · 旅程已离线保存" : "起飞前请关闭移动网络"}</small>
              <span class="cabin-album">
                <img
                  src="${state.members.length === 5 ? "assets/group/group-2.webp" : selectedMembers()[0]?.photo || "assets/group/group-2.webp"}"
                  alt=""
                />
                <b>SEOUL PLAYLIST</b>
              </span>
            </div>
          </div>
          <div class="cabin-switch-wrap">
            <span>
              <small>FLIGHT MODE</small>
              <strong>${state.airplaneMode ? "ON" : "OFF"}</strong>
            </span>
            <button
              class="squish-switch ${state.airplaneMode ? "is-checked" : ""}"
              id="airplane-switch"
              type="button"
              role="switch"
              aria-checked="${state.airplaneMode}"
              aria-label="飞行模式"
            >
              <span class="squish-track"><i></i></span>
              <span class="squish-label">${icon("plane")} AIRPLANE</span>
            </button>
          </div>
        </div>
      </div>

      <div class="departure-copy departure-copy--cabin">
        <span class="eyebrow">SEAT 17A · WINDOW</span>
        <h1>舷窗关掉网络，<br /><em>把期待调成离线。</em></h1>
        <p>打开飞行模式，选一首歌。接下来的两个小时，只等云层慢慢把首尔推到眼前。</p>
        <div class="cabin-flight-path">
          <span>HOME</span><i><b></b></i><span>ICN</span>
          <small>${state.airplaneMode ? "CLEARED FOR TAKEOFF" : "WAITING FOR FLIGHT MODE"}</small>
        </div>
      </div>

      <aside class="departure-control-card departure-control-card--cabin">
        <span class="departure-stage-label">STEP 03 / IN YOUR SEAT</span>
        <div class="cabin-reminder ${state.airplaneMode ? "is-done" : ""}">
          <span>${state.airplaneMode ? icon("check") : icon("signal")}</span>
          <strong>${state.airplaneMode ? "飞行模式已开启" : "打开飞行模式"}</strong>
          <small>${state.airplaneMode ? "可以准备起飞" : "轻点右侧开关"}</small>
        </div>
        <button class="primary-button departure-next" id="departure-next" type="button" ${state.airplaneMode ? "" : "disabled"}>
          ${state.airplaneMode ? "系好安全带，起飞" : "等待起飞许可"} ${icon("arrow")}
        </button>
      </aside>
    </section>
  `;
}

function renderDepartureTakeoff() {
  return `
    <section class="takeoff-scene">
      <div class="takeoff-sky" aria-hidden="true">
        <span class="takeoff-glow"></span>
        <span class="takeoff-cloud takeoff-cloud--one"></span>
        <span class="takeoff-cloud takeoff-cloud--two"></span>
        <span class="takeoff-cloud takeoff-cloud--three"></span>
        <span class="takeoff-grid"></span>
      </div>
      <div class="takeoff-topline">
        <span>LT 0410 · HOME → INCHEON</span>
        <span>${state.airplaneMode ? "AIRPLANE MODE ON" : "AIRPLANE MODE OFF"}</span>
      </div>
      <div class="takeoff-copy">
        <span class="eyebrow">WINDOW VIEW · 09 APR 2027</span>
        <h1>穿过云层，<br /><em>去见他，也去见自己。</em></h1>
        <p>首尔的第一盏灯出现在云下面。手账还没写，故事已经开始变厚。</p>
      </div>
      ${flightPlaneMarkup()}
      <div class="takeoff-status">
        <span><small>LOCAL TIME</small><strong>10:42</strong></span>
        <i></i>
        <span><small>DESTINATION</small><strong>SEOUL</strong></span>
        <i></i>
        <span><small>MEMORIES</small><strong>READY</strong></span>
      </div>
      <button class="primary-button primary-button--light takeoff-arrive" id="arrive-seoul" type="button" disabled>
        抵达首尔，开始 DAY 1 ${icon("arrow")}
      </button>
    </section>
  `;
}

function renderDeparture() {
  const step = Math.min(3, Math.max(0, Number(state.departureStep) || 0));
  const labels = ["PACK", "GATE", "CABIN", "FLIGHT"];
  return `
    <main class="screen departure-screen departure-step-${step}">
      <header class="departure-head">
        <button
          class="icon-button"
          ${step === 0 ? 'data-go="lockscreen"' : 'id="departure-back"'}
          aria-label="返回上一步"
        >${icon("back")}</button>
        ${brandMark()}
        <div class="departure-progress" aria-label="出发流程进度">
          ${labels
            .map(
              (label, index) => `
                <span class="${index === step ? "is-active" : ""} ${index < step ? "is-done" : ""}">
                  <i>${index < step ? icon("check") : String(index + 1).padStart(2, "0")}</i>
                  <small>${label}</small>
                </span>
              `,
            )
            .join("")}
        </div>
      </header>

      <div class="departure-ambient" aria-hidden="true">
        <span class="departure-ambient-line departure-ambient-line--one"></span>
        <span class="departure-ambient-line departure-ambient-line--two"></span>
        <span class="departure-ambient-dot departure-ambient-dot--one"></span>
        <span class="departure-ambient-dot departure-ambient-dot--two"></span>
      </div>

      ${step === 0 ? renderDepartureWallet() : ""}
      ${step === 1 ? renderDepartureGate() : ""}
      ${step === 2 ? renderDepartureCabin() : ""}
      ${step === 3 ? renderDepartureTakeoff() : ""}
    </main>
  `;
}

function bindDeparture() {
  const step = Math.min(3, Math.max(0, Number(state.departureStep) || 0));

  document.querySelectorAll("[data-tilt]").forEach((element) => {
    const reset = () => {
      element.style.setProperty("--tilt-x", "0deg");
      element.style.setProperty("--tilt-y", "0deg");
      element.style.setProperty("--shine-x", "50%");
      element.style.setProperty("--shine-y", "30%");
    };

    element.addEventListener("pointermove", (event) => {
      if (window.matchMedia("(pointer: coarse)").matches) return;
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      element.style.setProperty("--tilt-x", `${(0.5 - y) * 10}deg`);
      element.style.setProperty("--tilt-y", `${(x - 0.5) * 12}deg`);
      element.style.setProperty("--shine-x", `${x * 100}%`);
      element.style.setProperty("--shine-y", `${y * 100}%`);
    });
    element.addEventListener("pointerleave", reset);
    reset();
  });

  if (step === 0) {
    document.querySelector("#wallet-passport")?.addEventListener("click", () => {
      state.passportOpen = !state.passportOpen;
      saveState();
      render({ animate: false });
    });

    document.querySelector("#wallet-boarding")?.addEventListener("click", (event) => {
      const boarding = event.currentTarget;
      if (state.boardingTorn || boarding.disabled) return;
      state.boardingTorn = true;
      saveState();
      boarding.classList.add("is-tearing");
      window.setTimeout(() => render({ animate: false }), 520);
    });

    document.querySelector("#departure-next")?.addEventListener("click", () => {
      if (!state.passportOpen || !state.boardingTorn) return;
      state.departureStep = 1;
      saveState();
      render();
    });
  }

  if (step === 1) {
    document.querySelector("#scan-boarding")?.addEventListener("click", (event) => {
      const scanner = event.currentTarget;
      if (state.boardingScanned) return;
      scanner.classList.add("is-scanning");
      window.setTimeout(() => {
        state.boardingScanned = true;
        saveState();
        render({ animate: false });
      }, 980);
    });

    document.querySelector("#departure-next")?.addEventListener("click", () => {
      if (!state.boardingScanned) return;
      state.departureStep = 2;
      saveState();
      render();
    });
  }

  if (step === 2) {
    document.querySelector("#airplane-switch")?.addEventListener("click", (event) => {
      const control = event.currentTarget;
      control.classList.add("is-squishing");
      state.airplaneMode = !state.airplaneMode;
      saveState();
      window.setTimeout(() => render({ animate: false }), 320);
    });

    document.querySelector("#departure-next")?.addEventListener("click", () => {
      if (!state.airplaneMode) return;
      state.departureStep = 3;
      saveState();
      render();
    });
  }

  if (step === 3) {
    const arrive = document.querySelector("#arrive-seoul");

    // The flight: drag the plane along the dashed path to Seoul. The
    // arrival button unlocks when the plane lands.
    const flightRoot = document.querySelector("#flight-path");
    if (flightRoot) {
      mountFlight(flightRoot, { arriveButton: arrive });
    }

    arrive?.addEventListener("click", () => {
      if (arrive.disabled) return;
      state.routeDay = 1;
      saveState();
      go("map");
      showToast("DAY 1：龙山、二村和第一顿首尔晚饭。");
    });
  }

  document.querySelector("#departure-back")?.addEventListener("click", () => {
    state.departureStep = Math.max(0, step - 1);
    saveState();
    render();
  });
}

