(function () {
  const { h, ROMAN, renderReading, renderQuestion } = UI;
  const app = document.getElementById("app");
  const SAVE = "teamlab_player";

  let S = null;          // snapshot {session, teams, players}
  let me = null;         // my player row
  let lab = null;
  let stopWatch = null;
  let viewKey = "";
  let busy = false;

  // ---------- Join ----------
  function joinView(prefill, error) {
    viewKey = "join";
    app.innerHTML = "";
    const code = h("input", { class: "field field-code", maxlength: "5", placeholder: "CODE", autocomplete: "off", spellcheck: "false", value: prefill?.code || "" });
    const name = h("input", { class: "field", maxlength: "20", placeholder: "First name + last initial", autocomplete: "off", value: prefill?.name || "" });
    const err = h("p", { class: "form-err", role: "alert", text: error || "" });
    const extra = h("div", {});
    const btn = h("button", { class: "btn btn-gold btn-lg", type: "submit", text: "Enter the lab" });
    code.addEventListener("input", () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); });
    const form = h("form", { class: "join-card", onsubmit: (e) => { e.preventDefault(); join(code.value, name.value, false, err, extra, btn); } },
      h("p", { class: "eyebrow", text: "Team Learning Lab" }),
      h("h1", { class: "display", text: "Join your class" }),
      h("label", { class: "lbl" }, "Game code", code),
      h("label", { class: "lbl" }, "Your name", name),
      err, extra, btn);
    const photo = h("figure", { class: "hero-photo" },
      h("figcaption", {}, h("span", { class: "eyebrow", text: "A message from your teachers" }), h("p", { class: "hero-quote", text: "Y\u2019all kick this lab\u2019s butt!" })),
      h("img", { src: "teachers.webp", alt: "Your teachers in karate uniforms" }));
    app.append(h("main", { class: "stage join-split" }, photo, form));
    (prefill?.code ? name : code).focus();
  }

  async function join(code, name, rejoin, err, extra, btn) {
    name = name.trim().replace(/\s+/g, " ");
    if (code.length < 5) { err.textContent = "Enter the 5-character code on the board."; return; }
    if (!name) { err.textContent = "Enter your name."; return; }
    btn.disabled = true; err.textContent = ""; extra.innerHTML = "";
    try {
      const session = await Store.sessionByCode(code);
      if (!session) { err.textContent = "No game with that code. Check the board."; btn.disabled = false; return; }
      if (session.status === "ended") { err.textContent = "That game has ended."; btn.disabled = false; return; }
      const players = await Store.list("players", { session_id: session.id });
      const same = players.find((p) => !p.kicked && p.name.toLowerCase() === name.toLowerCase());
      let row;
      if (same && !rejoin) {
        err.textContent = `Someone named “${same.name}” is already in this game.`;
        extra.append(h("div", { class: "rejoin" },
          h("button", { class: "btn btn-ghost", type: "button", text: `That's me — rejoin`, onclick: () => join(code, name, true, err, extra, btn) }),
          h("span", { class: "muted", text: "or add your last initial to your name." })));
        btn.disabled = false; return;
      }
      row = same || await Store.insert("players", { session_id: session.id, name, done_section: -1, answers: {}, exit_done: false, kicked: false });
      Store.local.set(SAVE, { code: session.code, sessionId: session.id, playerId: row.id });
      start(session.id, row.id);
    } catch (e) {
      console.error(e); err.textContent = "Couldn't connect. Check your internet and try again."; btn.disabled = false;
    }
  }

  // ---------- Live loop ----------
  function start(sessionId, playerId) {
    if (stopWatch) stopWatch();
    const refresh = async () => {
      try {
        S = await Store.snapshot(sessionId);
        me = S.all.find((p) => p.id === playerId) || null;
        if (!S.session || !me) { Store.local.del(SAVE); return joinView(null, "You were removed from the game. Join again with the code."); }
        lab = window.LABS[S.session.lab_id];
        render();
        // Help push the team forward (safe if several teammates do this at once).
        const team = myTeam();
        if (team && S.session.status === "running") {
          const mates = S.players.filter((p) => p.team_id === team.id);
          await Store.tryAdvance(team, mates, lab.rooms.length);
        }
      } catch (e) { console.error(e); }
    };
    stopWatch = Store.watch(sessionId, refresh);
    refresh();
  }
  const myTeam = () => S && me && S.teams.find((t) => t.id === me.team_id);
  const mates = () => S.players.filter((p) => p.team_id === me.team_id);

  // ---------- Render ----------
  function render() {
    renderView();
    if (window.FX && !surging) FX.show(!/^(room|exit)/.test(viewKey));
  }
  let surging = false;
  function renderView() {
    const s = S.session; const team = myTeam();
    document.body.classList.toggle("is-paused", s.status === "paused");
    if (me.kicked) { Store.local.del(SAVE); return simple("removed", "You've been removed", "Ask your teacher if this was a mistake.", true); }
    if (s.status === "ended") return endedView(team);
    if (!team) return simple("noteam", "You're in, " + me.name.split(" ")[0] + ".", s.status === "lobby" ? "Hang tight. Your teacher is putting teams together." : "Your teacher is placing you on a team.");
    if (s.status === "lobby") return lobbyView(team);
    if (team.section >= lab.rooms.length) return me.exit_done ? finishedView(team) : exitView(team);
    return roomView(team);
  }

  function topbar(team) {
    const bar = h("header", { class: "topbar" },
      h("div", { class: "brand" }, h("span", { class: "brand-mark", text: "TL" }), h("span", { class: "brand-name", text: lab.title })),
      team ? h("div", { class: "team-pill" }, h("span", { class: "gem g" + (team.idx % 10) }), h("span", { text: team.name })) : "");
    return bar;
  }

  function simple(key, title, sub, clear) {
    if (viewKey === key + title) return;
    viewKey = key + title;
    app.innerHTML = "";
    app.append(topbar(null), h("main", { class: "stage center" },
      h("div", { class: "hold" }, h("div", { class: "pulse-ring" }), h("h1", { class: "display", text: title }), h("p", { class: "lede", text: sub }),
        clear ? h("button", { class: "btn btn-ghost", text: "Back to join", onclick: () => joinView() }) : "")));
  }

  function lobbyView(team) {
    const key = "lobby" + team.id + mates().map((p) => p.id).join();
    if (viewKey === key) return; viewKey = key;
    app.innerHTML = "";
    app.append(topbar(team), h("main", { class: "stage center" },
      h("div", { class: "hold" },
        h("p", { class: "eyebrow", text: "You're on" }),
        h("h1", { class: "display", text: team.name }),
        h("ul", { class: "roster" }, mates().map((p) => h("li", { class: p.id === me.id ? "you" : "", text: p.name + (p.id === me.id ? " (you)" : "") }))),
        h("p", { class: "lede", text: "Your whole team must clear each room before anyone moves on. Waiting for your teacher to start." }))));
  }

  // ---------- Room ----------
  let roomState = null;
  function roomView(team) {
    const sec = team.section;
    const room = lab.rooms[sec];
    const key = "room" + sec + "|" + team.id;
    const prevKey = viewKey;
    if (viewKey !== key) {
      viewKey = key;
      buildRoom(team, sec, room);
      if (prevKey.startsWith("room") && sec > 0) unlockFx(sec);
    }
    updateRoomLive(team, sec);
  }

  function buildRoom(team, sec, room) {
    app.innerHTML = "";
    window.scrollTo(0, 0);
    const readingHost = h("div", { class: "reading" });
    const exhibit = h("article", { class: "exhibit" },
      h("p", { class: "eyebrow", text: room.kicker + " · of " + ROMAN[lab.rooms.length - 1] }),
      h("h1", { class: "room-title", text: room.title }),
      h("div", { class: "rule" }),
      readingHost);
    const sents = renderReading(room, readingHost);
    const qcol = h("div", { class: "qcol" });
    const hint = h("div", { class: "hint", hidden: true });
    const wait = h("div", { class: "waitcard", hidden: true });
    const steps = h("ol", { class: "steps" }, lab.rooms.map((r, i) => h("li", { class: i < sec ? "done" : i === sec ? "now" : "", title: r.title }, h("span", { text: ROMAN[i] }))));
    const dots = h("div", { class: "mates" });
    app.append(topbar(team),
      h("div", { class: "subbar" }, steps, dots),
      h("main", { class: "room" }, exhibit, h("aside", { class: "side" }, hint, wait, qcol)));
    roomState = { sec, room, exhibit, sents, qcol, hint, wait, dots, answers: Object.assign({}, me.answers || {}) };
    drawQuestions();
  }

  function drawQuestions() {
    const R = roomState; R.qcol.innerHTML = "";
    const qs = R.room.questions;
    let activeShown = false;
    qs.forEach((q, i) => {
      const done = !!R.answers[q.id];
      if (done) { R.qcol.append(renderQuestion(q, { done: true, reading: { sents: R.sents, roomEl: R.exhibit } }, i + 1).el); return; }
      if (!activeShown) {
        activeShown = true;
        const card = renderQuestion(q, { seed: me.id, reading: { sents: R.sents, roomEl: R.exhibit }, onCorrect: solved, lockout: 10 }, i + 1).el;
        card.classList.add("q-active", "enter");
        R.qcol.append(card);
        return;
      }
      R.qcol.append(h("section", { class: "q q-locked" }, h("div", { class: "q-meta" }, h("span", { class: "q-num", text: String(i + 1).padStart(2, "0") }), h("span", { class: "q-type", text: "Locked" })), h("div", { class: "lock-line" })));
    });
  }

  async function solved(qid) {
    const R = roomState;
    R.answers[qid] = true;
    const allDone = R.room.questions.every((q) => R.answers[q.id]);
    const patch = { answers: R.answers };
    if (allDone) patch.done_section = Math.max(me.done_section ?? -1, R.sec);
    Object.assign(me, patch);
    drawQuestions();
    updateRoomLive(myTeam(), R.sec);
    for (let i = 0; i < 3; i++) {
      try { await Store.update("players", { id: me.id }, patch); break; } catch (e) { await new Promise((r) => setTimeout(r, 800)); }
    }
  }

  function updateRoomLive(team, sec) {
    const R = roomState; if (!R) return;
    const list = mates();
    R.dots.innerHTML = "";
    list.forEach((p) => R.dots.append(h("span", { class: "mate" + ((p.done_section ?? -1) >= sec ? " clear" : ""), title: p.name },
      h("span", { class: "mate-dot" }), h("span", { text: p.id === me.id ? "You" : p.name.split(" ")[0] }))));
    if (team.hint) { R.hint.hidden = false; R.hint.innerHTML = ""; R.hint.append(h("span", { class: "eyebrow", text: "Hint from your teacher" }), h("p", { text: team.hint })); }
    else R.hint.hidden = true;
    const iDone = (me.done_section ?? -1) >= sec;
    if (iDone) {
      const left = list.filter((p) => (p.done_section ?? -1) < sec);
      R.wait.hidden = false; R.wait.innerHTML = "";
      R.wait.append(
        h("p", { class: "eyebrow", text: "Room cleared" }),
        h("h2", { class: "wait-title", text: left.length ? "Waiting on your team" : "Opening the next room…" }),
        left.length ? h("ul", { class: "waiting-on" }, left.map((p) => h("li", { text: p.name }))) : "",
        left.length ? h("p", { class: "muted", text: "Go help them out loud. Explain why, don't just tell them the answer." }) : "");
      R.qcol.classList.add("dim");
    } else { R.wait.hidden = true; R.qcol.classList.remove("dim"); }
  }

  function unlockFx(sec) {
    const fx = h("div", { class: "unlock-fx" },
      h("div", { class: "unlock-ring" }),
      h("p", { class: "eyebrow", text: "Your team cleared it" }),
      h("h2", { class: "display", text: lab.rooms[sec].kicker + " unlocked" }),
      h("p", { class: "lede", text: lab.rooms[sec].title }));
    document.body.append(fx);
    electrify();
    setTimeout(() => fx.classList.add("out"), 1900);
    setTimeout(() => fx.remove(), 2600);
  }
  function electrify() {
    if (!window.FX) return;
    surging = true; FX.show(true); FX.surge(2400); document.body.classList.add("fx-surge");
    setTimeout(() => { surging = false; document.body.classList.remove("fx-surge"); FX.show(!/^(room|exit)/.test(viewKey)); }, 2600);
  }

  // ---------- Exit ticket ----------
  function exitView(team) {
    const key = "exit" + team.id;
    if (viewKey === key) return;
    const wasRoom = viewKey.startsWith("room");
    viewKey = key; roomState = null;
    app.innerHTML = "";
    window.scrollTo(0, 0);
    const cards = lab.exit.map((q, i) => renderQuestion(q, { exit: true, seed: me.id, reading: { sents: [], roomEl: document.body } }, i + 1));
    const err = h("p", { class: "form-err" });
    const btn = h("button", { class: "btn btn-gold btn-lg", type: "button", text: "Submit exit ticket" });
    btn.addEventListener("click", async () => {
      const vals = {}; let missing = false;
      lab.exit.forEach((q, i) => { const v = cards[i].value(); if (!v || (v.text !== undefined && !v.text)) missing = true; vals[q.id] = v; });
      if (missing) { err.textContent = "Answer every question before you submit."; return; }
      btn.disabled = true; err.textContent = "";
      try { await Store.update("players", { id: me.id }, { exit: vals, exit_done: true }); me.exit_done = true; me.exit = vals; viewKey = ""; render(); }
      catch (e) { err.textContent = "Couldn't save. Try again."; btn.disabled = false; }
    });
    app.append(topbar(team), h("main", { class: "stage narrow" },
      h("p", { class: "eyebrow", text: "Your team escaped · Final step" }),
      h("h1", { class: "display", text: "Exit ticket" }),
      h("p", { class: "lede", text: "This one is just you. No help from teammates." }),
      h("div", { class: "exit-list" }, cards.map((c) => c.el)), err, btn));
    if (wasRoom) unlockFxText("Escaped", "All rooms cleared");
  }
  function unlockFxText(t, sub) {
    const fx = h("div", { class: "unlock-fx" }, h("div", { class: "unlock-ring" }), h("h2", { class: "display", text: t }), h("p", { class: "lede", text: sub }));
    document.body.append(fx); electrify(); setTimeout(() => fx.classList.add("out"), 1900); setTimeout(() => fx.remove(), 2600);
  }

  function place(team) {
    const done = S.teams.filter((t) => t.finished_at).sort((a, b) => (a.finished_at < b.finished_at ? -1 : 1));
    const i = done.findIndex((t) => t.id === team.id);
    return i < 0 ? null : i + 1;
  }
  const ordinal = (n) => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || "th");

  function finishedView(team) {
    const p = place(team);
    const key = "fin" + team.id + p;
    if (viewKey === key) return; viewKey = key;
    app.innerHTML = "";
    app.append(topbar(team), h("main", { class: "stage center" }, h("div", { class: "hold" },
      h("p", { class: "eyebrow", text: "Complete" }),
      h("h1", { class: "display xl", text: p ? ordinal(p) : "Escaped" }),
      h("p", { class: "lede", text: p ? `${team.name} finished ${ordinal(p)}. Your exit ticket is in.` : "Your exit ticket is in." }))));
  }

  function endedView(team) {
    const key = "ended";
    if (viewKey === key) return; viewKey = key;
    Store.local.del(SAVE);
    app.innerHTML = "";
    const p = team && team.finished_at ? place(team) : null;
    app.append(topbar(team), h("main", { class: "stage center" }, h("div", { class: "hold" },
      h("p", { class: "eyebrow", text: "Game over" }),
      h("h1", { class: "display", text: p ? `${team.name} finished ${ordinal(p)}` : "Thanks for playing" }),
      h("p", { class: "lede", text: "Your teacher ended the lab." }))));
  }

  // ---------- Boot ----------
  async function boot() {
    if (Store.mode === "demo") document.body.append(h("div", { class: "demo-flag", text: "Demo mode · add Supabase keys in js/config.js to go live" }));
    const params = new URLSearchParams(location.search);
    const saved = Store.local.get(SAVE);
    const urlCode = (params.get("code") || "").toUpperCase();
    if (saved && (!urlCode || urlCode === saved.code)) {
      try {
        const rows = await Store.list("players", { id: saved.playerId });
        const s = await Store.list("sessions", { id: saved.sessionId });
        if (rows[0] && !rows[0].kicked && s[0] && s[0].status !== "ended") return start(saved.sessionId, saved.playerId);
      } catch (e) {}
      Store.local.del(SAVE);
    }
    joinView({ code: urlCode });
  }
  document.body.append(h("div", { class: "pause-veil" }, h("div", {}, h("p", { class: "eyebrow", text: "Paused" }), h("h2", { class: "display", text: "Eyes up front" }))));
  boot();
})();
