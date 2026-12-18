/* -------------------------------------------------------------------------- */
/* Screens Opening                                                           */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Opening desk                                                               */
/* -------------------------------------------------------------------------- */

/* The desk is a cork board seen from above: the journal sits in the middle,
   notes are pinned around it, and a card of tickets leans against the frame.
   It is the only screen that still uses the old flat layout, because the
   board itself does the work. */
function renderDesk() {
  return `
    <main class="screen opening-screen">
      <header class="opening-head">
        ${brandMark("brand-lockup--large")}
        <div class="opening-code">
          <span>SEOUL / 2027</span>
          <span>TRACE NO. 0410</span>
        </div>
      </header>

      <section class="desk-stage opening-desk" aria-label="出发前的桌面">
        <div class="pegboard" aria-hidden="true"></div>
        <div class="desk-shelf shelf-top" aria-hidden="true"></div>
        <div class="desk-shelf shelf-left" aria-hidden="true"></div>

        <div class="flight-strip">
          <span>YOUR CITY</span>
          <i></i>
          <span>ICN</span>
          <strong>09 APR 2027</strong>
        </div>

        <button
          class="desk-journal"
          id="desk-journal"
          type="button"
          aria-label="翻开手账目录"
          aria-expanded="false"
        >
          <span class="journal-shadow" aria-hidden="true"></span>
          <span class="journal-inside" aria-hidden="true">
            <span class="journal-inside-kicker">LIGHT TRACE / SEOUL 2027</span>
            <strong>CONTENTS</strong>
            <span class="journal-toc">
              <span><b>01</b><em>COVER</em><small>封面与名字</small></span>
              <span><b>02</b><em>TRACE</em><small>同行成员</small></span>
              <span><b>03</b><em>SEOUL</em><small>两天追光路线</small></span>
              <span><b>04</b><em>STAGE</em><small>演唱会现场</small></span>
              <span><b>05</b><em>HOME</em><small>带回桌面的十二件物品</small></span>
            </span>
            <span class="journal-inside-cta">TAP TO ENTER <span aria-hidden="true">→</span></span>
          </span>
          <span class="journal-object-inner">
            <span class="journal-cover-face">
              <img src="assets/covers/cobalt.webp" alt="蓝色 Campus 手账封面" />
              <span class="journal-symbol"><img src="assets/logos/mark-cream.png" alt="" /></span>
              <span class="journal-title">
                <em>LIGHT</em>
                <strong>TRACE</strong>
                <small>SEOUL JOURNAL · 2027</small>
              </span>
              <span class="journal-open-hint">翻开目录 ${icon("arrow")}</span>
            </span>
            <span class="journal-cover-back">
              <span class="journal-back-mark"><img src="assets/logos/mark-black.png" alt="" /></span>
              <span class="journal-back-copy">FOR THE DAYS<br />WE FOLLOWED<br />THE LIGHT.</span>
              <span class="journal-back-pocket">CORTIS · SEOUL<br />09—11 APR 2027</span>
            </span>
          </span>
        </button>

        <div class="desk-passport" aria-label="护照道具">
          <img src="assets/passport/passport-illustrated.webp" alt="蓝色插画护照与印章" />
          <span>PASSPORT / ICN</span>
        </div>

        <div class="desk-ticket">
          <span>CORTIS TOUR</span>
          <strong>LIGHT TRACE</strong>
          <small>10 APR 2027 · 18:30</small>
          <b>KSPO DOME</b>
        </div>

        <button class="desk-ball" type="button" aria-label="CORTIS Ball 周边">
          <img src="assets/products/cortis-ball-green.png" alt="绿色 CORTIS Ball" />
        </button>

        <div class="desk-strap" aria-hidden="true">
          <span>TRACE</span>
        </div>

        <div class="desk-phone" aria-label="手机道具">
          <div class="phone-speaker"></div>
          <div class="desk-phone-screen">
            <span class="phone-time-small">21:47</span>
            <div class="phone-notification">
              <img src="assets/logos/mark-mint.png" alt="" />
              <span>
                <strong>TRACE</strong>
                <small>首尔手账等待开启</small>
              </span>
            </div>
            <span class="phone-lock-dot"></span>
          </div>
        </div>

        <div class="opening-caption">
          <span>BEFORE THE FLIGHT</span>
          <p>空白的桌面，正在等一场旅行把它填满。</p>
        </div>
      </section>

      <footer class="opening-footer">
        <span>AN INTERACTIVE FAN JOURNAL</span>
        <span>DESK → SEOUL → HOME</span>
      </footer>
    </main>
  `;
}

function bindDesk() {
  const journal = document.querySelector("#desk-journal");
  if (!journal) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let navigating = false;
  let pinnedOpen = false;

  const setOpen = (open) => {
    journal.classList.toggle("is-book-open", open);
    journal.setAttribute("aria-expanded", String(open));
    journal.setAttribute("aria-label", open ? "进入手账目录" : "翻开手账目录");
  };

  const enter = () => {
    if (navigating) return;
    navigating = true;
    journal.classList.add("is-entering");
    window.setTimeout(() => go("cover"), reduceMotion ? 0 : 260);
  };

  // Desktop previews the contents on hover. A click on the opened book enters.
  if (finePointer && !reduceMotion) {
    journal.addEventListener("pointerenter", () => setOpen(true));
    journal.addEventListener("pointerleave", () => {
      if (!pinnedOpen && document.activeElement !== journal) setOpen(false);
    });
  }

  journal.addEventListener("focus", () => setOpen(true));
  journal.addEventListener("blur", () => {
    if (!pinnedOpen && !journal.matches(":hover")) setOpen(false);
  });

  journal.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    journal.click();
  });

  journal.addEventListener("click", () => {
    if (!journal.classList.contains("is-book-open")) {
      pinnedOpen = true;
      setOpen(true);
      return;
    }
    enter();
  });

  // On touch screens, reveal the table of contents when the book reaches view.
  if (!finePointer || reduceMotion) {
    if (reduceMotion) {
      setOpen(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        pinnedOpen = true;
        setOpen(true);
        observer.disconnect();
      },
      { threshold: 0.65 },
    );
    observer.observe(journal);
  }
}

/* -------------------------------------------------------------------------- */
/* Cover + members                                                            */
/* -------------------------------------------------------------------------- */

function renderCover() {
  const cover = coverById(state.cover);
  return `
    <main class="screen cover-screen">
      <header class="flow-head">
        <button class="icon-button" data-go="desk" aria-label="返回桌面">${icon("back")}</button>
        ${brandMark()}
        <span class="flow-count">01 / 03</span>
      </header>

      <section class="cover-layout">
        <div class="cover-intro window-card window-card--wide" data-chrome="CAMPUS JOURNAL · 封面">
          <span class="eyebrow">CHOOSE A COVER</span>
          <h1>先选一张<br /><em>旅行封皮。</em></h1>
          <p>它会从出发的桌面，一直陪你到回家的最后一页。</p>
          <span class="hand-note">
            <img src="assets/travel/travel-note.webp" alt="" aria-hidden="true" />
            今天也要认真地留下一点什么。
          </span>
        </div>

        <div class="book-showcase window-card" data-chrome="COVER PREVIEW">
          <div class="book-spine" style="--spine:${cover.color}"></div>
          <div class="book-preview" id="cover-preview">
            <img id="cover-image" src="${cover.src}" alt="${cover.name} Campus 手账封面" />
            <div class="book-overlay-title">
              <strong>LIGHT</strong>
              <span>TRACE</span>
              <small>SEOUL · 09—11 APR 2027</small>
            </div>
            <img class="book-overlay-mark" src="assets/logos/mark-cream.png" alt="" />
          </div>
          <span class="book-elastic" aria-hidden="true"></span>
        </div>

        <div class="cover-controls window-card" data-chrome="选择封面与名字">
          <span class="control-label">COVER COLOR</span>
          <div class="cover-swatches" role="group" aria-label="选择封皮颜色">
            ${COVERS.map(
              (item) => `
                <button
                  class="cover-swatch ${state.cover === item.id ? "is-selected" : ""}"
                  type="button"
                  data-cover="${item.id}"
                  aria-label="${item.name}"
                  aria-pressed="${state.cover === item.id}"
                  style="--swatch:${item.color}"
                >
                  <span></span>
                </button>
              `,
            ).join("")}
          </div>
          <div class="cover-current">
            <span>SELECTED</span>
            <strong id="cover-name">${cover.name}</strong>
          </div>
          <button class="primary-button primary-button--wide" id="cover-next" type="button">
            打开这本手账 ${icon("arrow")}
          </button>
        </div>
      </section>

      <footer class="flow-footer">
        <span>KOKUYO CAMPUS / DIGITAL NOTEBOOK</span>
        <span>YOUR COLOR STAYS WITH THE STORY</span>
      </footer>
    </main>
  `;
}

function bindCover() {
  document.querySelectorAll("[data-cover]").forEach((button) => {
    button.addEventListener("click", () => {
      state.cover = button.dataset.cover;
      const cover = coverById(state.cover);
      document.querySelector("#cover-image").src = cover.src;
      document.querySelector("#cover-name").textContent = cover.name;
      document.querySelector(".book-spine").style.setProperty("--spine", cover.color);
      document.querySelectorAll("[data-cover]").forEach((item) => {
        const selected = item.dataset.cover === state.cover;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      saveState();
    });
  });

  document.querySelector("#cover-next").addEventListener("click", () => go("members"));
}

function renderMembers() {
  const members = selectedMembers();
  return `
    <main class="screen members-screen">
      <header class="flow-head">
        <button class="icon-button" data-go="cover" aria-label="返回封皮选择">${icon("back")}</button>
        ${brandMark()}
        <span class="flow-count">02 / 03</span>
      </header>

      <section class="member-layout">
        <div class="member-copy window-card" data-chrome="PICK YOUR TRACE · 同行成员">
          <span class="eyebrow">PICK YOUR TRACE</span>
          <h1>想把谁的照片<br /><em>放进第一页？</em></h1>
          <p>可选 1—5 位。拖动照片到页面里，或者直接点选。</p>
        </div>

        <div class="member-book window-card" data-chrome="PHOTO POCKET · 照片">
          <div class="member-book-spine" style="--spine:${coverById(state.cover).color}"></div>
          <div class="member-page member-dropzone" id="member-dropzone">
            <span class="page-date">09 APR 2027 / ICN → SEOUL</span>
            <div class="member-collage ${members.length ? "has-members" : ""}">
              ${
                members.length
                  ? members
                      .map(
                        (member, index) => `
                          <button
                            class="selected-polaroid selected-polaroid--${index + 1}"
                            type="button"
                            data-remove-member="${member.id}"
                            aria-label="移除 ${member.name}"
                            style="--member-color:${member.color}"
                          >
                            <img src="${member.photo}" alt="${member.name}" />
                            <span>${member.name}</span>
                            <i>${icon("close")}</i>
                          </button>
                        `,
                      )
                      .join("")
                  : `
                    <div class="empty-photo-slot">
                      <img src="assets/logos/mark-mint.png" alt="" />
                      <span>DROP A PHOTO HERE</span>
                    </div>
                  `
              }
            </div>
            <span class="page-corner page-corner--one">TRACE<br />OF<br />LIGHT</span>
            <span class="page-corner page-corner--two">04.10<br />KSPO</span>
            <span class="page-line page-line--one"></span>
            <span class="page-line page-line--two"></span>
          </div>
        </div>

        <div class="member-pocket-wrap">
          <div class="pocket-label">
            <span>PHOTO POCKET</span>
            <strong>${state.members.length} / 5</strong>
          </div>
          <div class="member-pocket">
            ${MEMBERS.map(
              (member) => `
                <button
                  class="member-card ${state.members.includes(member.id) ? "is-picked" : ""}"
                  type="button"
                  data-member="${member.id}"
                  aria-pressed="${state.members.includes(member.id)}"
                  style="--member-color:${member.color}"
                >
                  <span class="member-card-photo">
                    <img src="${member.photo}" alt="${member.name}" draggable="false" />
                  </span>
                  <span class="member-card-name">
                    <strong>${member.name}</strong>
                    <small>${member.ko}</small>
                  </span>
                  <i class="member-picked-mark">${icon("check")}</i>
                </button>
              `,
            ).join("")}
          </div>
        </div>

        <div class="member-next-wrap">
          <p id="member-guidance">${
            state.members.length
              ? state.members.length === 5
                ? "五个人都到齐了。属于 CORTIS 的完整一页。"
                : "照片已经贴上，还可以继续选。"
              : "至少选择一位成员，才能继续。"
          }</p>
          <button
            class="primary-button"
            id="members-next"
            type="button"
            ${state.members.length ? "" : "disabled"}
          >
            贴好照片 ${icon("arrow")}
          </button>
        </div>
      </section>

      <span class="member-drag-ghost" id="member-drag-ghost" aria-hidden="true"></span>
      <footer class="flow-footer">
        <span>PHOTO POCKET / 05 MEMBERS</span>
        <span>YOUR CHOICE STAYS ON THE LOCK SCREEN</span>
      </footer>
    </main>
  `;
}

function bindMembers() {
  let ghost = null;
  let suppressClick = false;

  document.querySelectorAll("[data-member]").forEach((card) => {
    card.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const id = card.dataset.member;
      const member = memberById(id);
      const startX = event.clientX;
      const startY = event.clientY;
      let moved = false;

      suppressClick = false;
      card.setPointerCapture(event.pointerId);

      const onMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        if (Math.hypot(dx, dy) > 8) moved = true;
        if (!moved) return;

        if (!ghost) {
          ghost = document.querySelector("#member-drag-ghost");
          ghost.innerHTML = `
            <span class="drag-ghost-photo"><img src="${member.photo}" alt="" /></span>
            <span>${member.name}</span>
          `;
          ghost.style.setProperty("--member-color", member.color);
          ghost.classList.add("is-visible");
          card.classList.add("is-dragging-source");
        }
        ghost.style.left = `${moveEvent.clientX}px`;
        ghost.style.top = `${moveEvent.clientY}px`;
      };

      const onEnd = (endEvent) => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerup", onEnd);
        card.removeEventListener("pointercancel", onEnd);

        const dropzone = document.querySelector("#member-dropzone");
        const dropRect = dropzone?.getBoundingClientRect();
        const inside =
          dropRect &&
          endEvent.clientX >= dropRect.left &&
          endEvent.clientX <= dropRect.right &&
          endEvent.clientY >= dropRect.top &&
          endEvent.clientY <= dropRect.bottom;

        ghost?.classList.remove("is-visible");
        card.classList.remove("is-dragging-source");
        ghost = null;

        if ((moved && inside) || (!moved && event.pointerType !== "mouse")) {
          toggleMember(id);
        } else if (!moved && event.pointerType === "mouse") {
          suppressClick = true;
          toggleMember(id);
        }
      };

      card.addEventListener("pointermove", onMove);
      card.addEventListener("pointerup", onEnd);
      card.addEventListener("pointercancel", onEnd);
    });

    card.addEventListener("click", () => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      if (window.matchMedia("(pointer: coarse)").matches) return;
      toggleMember(card.dataset.member);
    });

    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleMember(card.dataset.member);
      }
    });
  });

  document.querySelectorAll("[data-remove-member]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleMember(button.dataset.removeMember);
    });
  });

  document.querySelector("#members-next")?.addEventListener("click", () => {
    if (!state.members.length) {
      showToast("至少选择一位成员。");
      return;
    }
    go("identity");
  });
}

function toggleMember(id) {
  if (state.members.includes(id)) {
    state.members = state.members.filter((memberId) => memberId !== id);
  } else {
    state.members = [...state.members, id];
  }
  saveState();
  render({ animate: false });
}

function renderIdentity() {
  return `
    <main class="screen identity-screen">
      <header class="flow-head">
        <button class="icon-button" data-go="members" aria-label="返回成员选择">${icon("back")}</button>
        ${brandMark()}
        <span class="flow-count">03 / 03</span>
      </header>

      <section class="identity-layout">
        <div class="identity-book window-card" data-chrome="IDENTITY · 名字">
          <div class="identity-cover">
            <img src="${coverById(state.cover).src}" alt="" />
          </div>
          <div class="identity-inside">
            <span class="page-date">THIS JOURNAL BELONGS TO</span>
            <div class="identity-mini-stack">
              ${selectedMembers()
                .slice(0, 5)
                .map(
                  (member, index) => `
                    <img
                      src="${member.photo}"
                      alt="${member.name}"
                      style="--index:${index};--member-color:${member.color}"
                    />
                  `,
                )
                .join("")}
            </div>
            <label class="name-field">
              <span>这本手账属于</span>
              <input
                id="nickname"
                type="text"
                maxlength="16"
                autocomplete="off"
                placeholder="写下你的名字"
                value="${escapeHtml(state.nickname)}"
              />
            </label>
            <p class="identity-note">名字可以留空。重要的是，你已经把它带在身上。</p>
          </div>
          <button class="stamp-button" id="stamp-button" type="button">
            <img src="assets/logos/mark-black.png" alt="" />
            <span>STAMP<br /><strong>SEOUL 2027</strong></span>
          </button>
        </div>

        <div class="identity-copy window-card" data-chrome="你的名字">
          <span class="eyebrow">MAKE IT YOURS</span>
          <h1>最后一件事：<br /><em>给它一个主人。</em></h1>
          <p>按下印章之后，手机就会亮起来。第一次解锁，会看见你刚刚选好的人。</p>
          <div class="identity-members">
            ${selectedMembers()
              .map((member) => `<span style="--member-color:${member.color}">${member.name}</span>`)
              .join("")}
          </div>
        </div>
      </section>
    </main>
  `;
}

function bindIdentity() {
  const input = document.querySelector("#nickname");
  input?.addEventListener("input", () => {
    state.nickname = input.value.slice(0, 16);
    saveState();
  });

  document.querySelector("#stamp-button")?.addEventListener("click", () => {
    const stamp = document.querySelector("#stamp-button");
    stamp.classList.add("is-stamping");
    saveState();
    window.setTimeout(() => go("lockscreen"), 640);
  });
}

