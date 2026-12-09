(function () {
  const { h, ROMAN, renderReading, renderQuestion } = UI;
  const app = document.getElementById("app");
  const SAVE = "teamlab_player";
  const LOCKOUT = 5;

  let S = null, me = null, lab = null, stopWatch = null;
  let viewKey = "", roomState = null;
  let lastAttackSeen = new Date().toISOString();
  let applyingRewind = false;

  const solo = () => S && S.session.mode === "solo";
  const myTeam = () => S && me && S.teams.find((t) => t.id === me.team_id);
  const mates = () => S.players.filter((p) => p.team_id === me.team_id);
  const first = (n) => n.split(" ")[0];

  // ---------- Toasts ----------
  const toasts = h("div", { class: "toasts", "aria-live": "polite" });
  document.body.append(toasts);
  function toast(text, kind) {
    const t = h("div", { class: "toast " + (kind || "") , text });
    toasts.append(t);
    setTimeout(() => t.classList.add("out"), 3600);
    setTimeout(() => t.remove(), 4200);
  }

  // ---------- Join ----------
  function joinView(prefill, error) {
    viewKey = "join";
    app.innerHTML = "";
    let found = null;
    const code = h("input", { class: "field field-code", maxlength: "5", placeholder: "CODE", autocomplete: "off", spellcheck: "false", value: prefill?.code || "" });
    const name = h("input", { class: "field", maxlength: "20", placeholder: "First name + last initial", autocomplete: "off", value: prefill?.name || "" });
    const teamSel = h("select", { class: "field" });
    const teamLbl = h("label", { class: "lbl", hidden: true }, "Team #", teamSel);
    const err = h("p", { class: "form-err", role: "alert", text: error || "" });
    const extra = h("div", {});
    const btn = h("button", { class: "btn btn-gold btn-lg", type: "submit", text: "Enter the lab" });

    async function lookup() {
      const c = code.value;
      found = null; teamLbl.hidden = true;
      if (c.length < 5) return;
      try {
        const s = await Store.sessionByCode(c);
        if (code.value !== c) return;
        if (!s) { err.textContent = "No game with that code. Check the board."; return; }
        if (s.status === "ended") { err.textContent = "That game has ended."; return; }
        err.textContent = "";
        found = s;
        if (s.mode !== "solo") {
          const [teams, players] = await Promise.all([Store.list("teams", { session_id: s.id }), Store.list("players", { session_id: s.id })]);
          teams.sort((a, b) => a.idx - b.idx);
          teamSel.innerHTML = "";
          teamSel.append(h("option", { value: "", text: "Pick your team" }));
          teams.forEach((t) => {
            const n = players.filter((p) => p.team_id === t.id && !p.kicked).length;
            teamSel.append(h("option", { value: t.id, text: `${t.name}${n ? ` · ${n} joined` : ""}` }));
          });
          teamLbl.hidden = false;
        }
      } catch (e) { console.error(e); err.textContent = "Couldn't connect. Check your internet."; }
    }
    code.addEventListener("input", () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); lookup(); });
    const form = h("form", { class: "join-card", onsubmit: (e) => { e.preventDefault(); join(found, code.value, name.value, teamSel.value, false, err, extra, btn); } },
      h("p", { class: "eyebrow", text: "Barwise Live Labs" }),
      h("h1", { class: "display", text: "Join your class" }),
      h("label", { class: "lbl" }, "Game code", code),
      h("label", { class: "lbl" }, "Your name", name),
      teamLbl,
      err, extra, btn,
      h("a", { class: "teacher-link", href: "host.html", text: "Teacher login" }));
    const photo = h("figure", { class: "hero-photo" },
      h("figcaption", {}, h("span", { class: "eyebrow", text: "A message from your teachers" }), h("p", { class: "hero-quote", text: "Y’all kick this lab’s butt!" })),
      h("img", { src: "teachers.webp", alt: "Your teachers in karate uniforms" }));
    app.append(h("main", { class: "stage join-split" }, photo, form));
    (prefill?.code ? name : code).focus();
    if (prefill?.code) lookup();
  }

  async function join(session, code, name, teamId, rejoin, err, extra, btn) {
    name = name.trim().replace(/\s+/g, " ");
    if (code.length < 5) { err.textContent = "Enter the 5-character code on the board."; return; }
    if (!session) { err.textContent = "Check the game code."; return; }
    if (!name) { err.textContent = "Enter your name."; return; }
    btn.disabled = true; err.textContent = ""; extra.innerHTML = "";
    try {
      const players = await Store.list("players", { session_id: session.id });
      const same = players.find((p) => !p.kicked && p.name.toLowerCase() === name.toLowerCase());
      if (same && !rejoin) {
        err.textContent = `Someone named “${same.name}” is already in this game.`;
        extra.append(h("div", { class: "rejoin" },
          h("button", { class: "btn btn-ghost", type: "button", text: "That's me — rejoin", onclick: () => join(session, code, name, teamId, true, err, extra, btn) }),
          h("span", { class: "muted", text: "or add your last initial to your name." })));
        btn.disabled = false; return;
      }
      let row = same;
      if (!row) {
        if (session.mode === "solo") {
          const teams = await Store.list("teams", { session_id: session.id });
          const t = await Store.insert("teams", { session_id: session.id, name, idx: teams.length, section: 0 });
          teamId = t.id;
        } else if (!teamId) { err.textContent = "Pick your team."; btn.disabled = false; return; }
        row = await Store.insert("players", { session_id: session.id, name, team_id: teamId, done_section: -1, answers: {}, qstate: {}, score: 0, streak: 0, powerups: [], exit_done: false, kicked: false });
      }
      Store.tab.set(SAVE, { code: session.code, sessionId: session.id, playerId: row.id });
      start(session.id, row.id);
    } catch (e) {
      console.error(e); err.textContent = "Couldn't connect. Check your internet and try again."; btn.disabled = false;
    }
  }

  // ---------- Live loop ----------
  async function start(sessionId, playerId) {
    if (stopWatch) stopWatch();
    try { lab = await Store.sessionLab(sessionId); } catch (e) {}
    const refresh = async () => {
      try {
        S = await Store.snapshot(sessionId);
        checkScare();
        me = S.all.find((p) => p.id === playerId) || null;
        if (!S.session || !me) { Store.tab.del(SAVE); return joinView(null, "You were removed from the game. Join again with the code."); }
        if (!lab) lab = await Store.sessionLab(sessionId) || window.LABS[S.session.lab_id];
        if (!lab) return;
        render();
        const team = myTeam();
        if (team && S.session.status === "running") {
          await checkAttacks(team);
          await Store.tryAdvance(team, mates(), lab.rooms.length);
        }
      } catch (e) { console.error(e); }
    };
    stopWatch = Store.watch(sessionId, refresh);
    refresh();
  }

  // Jump scare: fire once when the host triggers it (ignore old ones from before this page loaded).
  let scareSeen = null;
  function checkScare() {
    const at = S && S.session && S.session.scare_at;
    if (scareSeen === null) { scareSeen = at || ""; return; }
    if (at && at !== scareSeen) {
      scareSeen = at;
      if (Date.now() - new Date(at).getTime() < 15000 && window.Scare) Scare.play();
    }
  }

  async function checkAttacks(team) {
    const a = team.last_attack;
    if (a && a.at > lastAttackSeen) {
      lastAttackSeen = a.at;
      if (a.type === "freeze") toast(`${a.by} froze ${solo() ? "you" : "your team"} for 15 seconds!`, "bad");
      if (a.type === "rewind") toast(`${a.by} rewound ${solo() ? "you" : "your team"} one question!`, "bad");
      if (a.type === "blocked") toast(`Your shield blocked ${a.by}'s ${Game.POWERS[a.power]?.name || "attack"}!`, "good");
    }
    if (applyingRewind) return;
    const patch = Game.rewindPatch(me, team, lab);
    if (!patch) return;
    applyingRewind = true;
    try {
      Object.assign(me, patch);
      await Store.update("players", { id: me.id }, patch);
      if (roomState && roomState.sec === team.section) { roomState.answers = Object.assign({}, me.answers); drawQuestions(); updateRoomLive(team, team.section); }
    } finally { applyingRewind = false; }
  }

  // ---------- Render ----------
  function render() {
    if (!document.body.classList.contains("steady")) setTimeout(() => document.body.classList.add("steady"), 900);
    const s = S.session; const team = myTeam();
    document.body.classList.toggle("is-paused", s.status === "paused");
    if (me.kicked) { Store.tab.del(SAVE); return simple("removed", "You've been removed", "Ask your teacher if this was a mistake.", true); }
    if (s.status === "ended") return endedView(team);
    if (!team) return simple("noteam", "You're in, " + first(me.name) + ".", "Your teacher is placing you on a team.");
    if (s.status === "lobby") return lobbyView(team);
    if (team.section >= lab.rooms.length) return me.exit_done ? finishedView(team) : exitView(team);
    return roomView(team);
  }

  function topbar(team) {
    return h("header", { class: "topbar" },
      h("div", { class: "brand" }, h("span", { class: "brand-mark", text: "TL" }), h("span", { class: "brand-name", text: lab.title })),
      h("div", { class: "row" },
        h("div", { class: "pts-pill" }, h("span", { class: "pts-num", "data-pts": "1", text: String(me.score || 0) }), h("span", { text: "pts" })),
        team && !solo() ? h("div", { class: "team-pill" }, h("span", { class: "gem g" + (team.idx % 10) }), h("span", { text: team.name })) : "",
        homeOrLeave()));
  }
  // Finished or game over: "Home" just goes back to the join screen (keeps their results for the teacher).
  // Still playing: "Leave game" takes them out of the game.
  function homeOrLeave() {
    if (!me || !S) return "";
    const done = me.kicked || me.exit_done || S.session.status === "ended";
    return done
      ? h("button", { class: "btn btn-ghost sm leave-btn", type: "button", text: "Home", onclick: goHome })
      : h("button", { class: "btn btn-quiet sm leave-btn", type: "button", text: "Leave game", onclick: confirmLeave });
  }
  function goHome() {
    if (stopWatch) { stopWatch(); stopWatch = null; }
    Store.tab.del(SAVE);
    S = null; me = null; lab = null; roomState = null;
    document.body.classList.remove("is-paused");
    history.replaceState(null, "", location.pathname);
    joinView(null, "");
  }
  function confirmLeave() {
    const veil = h("div", { class: "modal-veil", onclick: (e) => { if (e.target === veil) veil.remove(); } },
      h("div", { class: "modal" },
        h("p", { class: "eyebrow", text: "Leave game" }),
        h("h2", { class: "wait-title", text: "Are you sure?" }),
        h("p", { class: "muted", text: "You'll lose your spot and your points. You can join again with the code, but you'll start over." }),
        h("div", { class: "row", style: "justify-content:center;margin-top:20px" },
          h("button", { class: "btn btn-ghost", type: "button", text: "Stay", onclick: () => veil.remove() }),
          h("button", { class: "btn btn-gold", type: "button", text: "Leave", onclick: async () => { veil.remove(); await leaveGame(); } }))));
    document.body.append(veil);
  }
  async function leaveGame() {
    const leaving = me, team = myTeam(), wasSolo = solo();
    if (stopWatch) { stopWatch(); stopWatch = null; }
    Store.tab.del(SAVE);
    try {
      await Store.update("players", { id: leaving.id }, { kicked: true, team_id: null });
      if (wasSolo && team) await Store.remove("teams", { id: team.id });
    } catch (e) { console.error(e); }
    S = null; me = null; lab = null; roomState = null;
    document.body.classList.remove("is-paused");
    joinView(null, "");
  }
  function updatePoints() { document.querySelectorAll("[data-pts]").forEach((el) => { el.textContent = String(me.score || 0); }); }

  function simple(key, title, sub, clear) {
    if (viewKey === key + title) return;
    viewKey = key + title;
    app.innerHTML = "";
    app.append(topbar(null), h("main", { class: "stage center" },
      h("div", { class: "hold" }, h("div", { class: "pulse-ring" }), h("h1", { class: "display", text: title }), h("p", { class: "lede", text: sub }),
        clear ? h("button", { class: "btn btn-ghost", text: "Back to home", onclick: goHome }) : "")));
  }

  function lobbyView(team) {
    const key = "lobby" + team.id + mates().map((p) => p.id).join();
    if (viewKey === key) return; viewKey = key;
    app.innerHTML = "";
    const pu = S.session.powerups;
    app.append(topbar(team), h("main", { class: "stage center" },
      h("div", { class: "hold" },
        h("p", { class: "eyebrow", text: solo() ? "Solo race" : "You're on" }),
        h("h1", { class: "display", text: solo() ? first(me.name) + ", you're in." : team.name }),
        solo() ? "" : h("ul", { class: "roster" }, mates().map((p) => h("li", { class: p.id === me.id ? "you" : "", text: p.name + (p.id === me.id ? " (you)" : "") }))),
        h("ul", { class: "rules" },
          h("li", { text: solo() ? "Race through every room. Most points wins." : "Your whole team must clear each room before anyone moves on." }),
          h("li", { text: "100 points for a right answer on the first try, 50 after a miss. A hint costs 20." }),
          pu ? h("li", { text: "Get 3 right in a row on the first try to earn a power-up." }) : ""),
        h("p", { class: "lede", text: "Waiting for your teacher to start." }))));
  }

  // ---------- Room ----------
  function roomView(team) {
    const sec = team.section;
    const key = "room" + sec + "|" + team.id;
    const prevKey = viewKey;
    if (viewKey !== key) {
      viewKey = key;
      buildRoom(team, sec, lab.rooms[sec]);
      if (prevKey.startsWith("room") && sec > 0) unlockFx(solo() ? "Room cleared" : "Your team cleared it", lab.rooms[sec].kicker + " unlocked", lab.rooms[sec].title);
    }
    updateRoomLive(team, sec);
  }

  function buildRoom(team, sec, room) {
    app.innerHTML = "";
    window.scrollTo(0, 0);
    const readingHost = h("div", { class: "reading" });
    const exhibit = h("article", { class: "exhibit" },
      h("p", { class: "eyebrow", text: room.kicker + " · of " + ROMAN[lab.rooms.length - 1] }),
      h("h1", { class: "room-title", text: UI.loc(room, "title") }),
      readingTools(room),
      h("div", { class: "rule" }),
      readingHost);
    const sents = renderReading(room, readingHost);
    const qcol = h("div", { class: "qcol" });
    const hint = h("div", { class: "hint", hidden: true });
    const wait = h("div", { class: "waitcard", hidden: true });
    const freeze = h("div", { class: "freeze", hidden: true });
    const steps = h("ol", { class: "steps" }, lab.rooms.map((r, i) => h("li", { class: i < sec ? "done" : i === sec ? "now" : "", title: r.title }, h("span", { text: ROMAN[i] }))));
    const dots = h("div", { class: "mates" });
    const powers = h("div", { class: "powerbar" });
    app.append(topbar(team),
      h("div", { class: "subbar" }, steps, powers, dots),
      h("main", { class: "room" }, exhibit, h("aside", { class: "side" }, hint, wait, h("div", { class: "qwrap" }, freeze, qcol))));
    roomState = { sec, room, exhibit, sents, qcol, hint, wait, dots, freeze, powers, answers: Object.assign({}, me.answers || {}), active: null };
    drawQuestions();
  }

  const canSimplify = () => false; // Simplify removed (doesn't fit a live team game)
  function simplifyQ(qid) {
    const qs = Object.assign({}, me.qstate || {}); qs[qid] = Object.assign({}, qs[qid], { s: 1 });
    me.qstate = qs; save({ qstate: qs }); drawQuestions();
  }
  // Listen / Spanish controls for the reading itself
  function readingTools(room) {
    const t = UI.T();
    const listen = h("button", { class: "tool", type: "button", onclick: () => {
      const txt = [...document.querySelectorAll(".reading .sent")].map((e) => e.textContent.replace(/^\S*\s/, (m) => m)).join(" ");
      UI.speak(txt, listen);
    } }, h("span", { class: "tool-i", text: "\u{1F50A}" }), h("span", { class: "tool-t", text: UI.lang === "es" ? "Escuchar la lectura" : "Listen to the reading" }));
    const langB = h("button", { class: "tool tool-lang", type: "button", onclick: () => UI.setLang(UI.lang === "es" ? "en" : "es") },
      h("span", { class: "tool-i", text: UI.lang === "es" ? "EN" : "ES" }), h("span", { class: "tool-t", text: t.lang }));
    return h("div", { class: "q-tools reading-tools" }, listen, langB);
  }
  UI.onLang(() => { if (S && me) { viewKey = ""; roomState = null; render(); } });

  function drawQuestions() {
    const R = roomState; R.qcol.innerHTML = ""; R.active = null;
    let activeShown = false;
    R.room.questions.forEach((q, i) => {
      const done = Game.has(R.answers, q.id);
      if (done) { R.qcol.append(renderQuestion(q, { done: true, reading: { sents: R.sents, roomEl: R.exhibit } }, i + 1).el); return; }
      if (!activeShown) {
        activeShown = true;
        const card = renderQuestion(q, {
          seed: me.id, lockout: LOCKOUT, state: (me.qstate || {})[q.id],
          reading: { sents: R.sents, roomEl: R.exhibit },
          onCorrect: solved, onMiss: missed, onHint: hinted,
          simplified: !!((me.qstate || {})[q.id] || {}).s, canSimplify: canSimplify(), onSimplify: simplifyQ,
          isFrozen: () => Game.frozen(myTeam()),
        }, i + 1).el;
        card.classList.add("q-active", "enter");
        R.active = card;
        R.qcol.append(card);
        return;
      }
      R.qcol.append(h("section", { class: "q q-locked" }, h("div", { class: "q-meta" }, h("span", { class: "q-num", text: String(i + 1).padStart(2, "0") }), h("span", { class: "q-type", text: "Locked" })), h("div", { class: "lock-line" })));
    });
  }

  async function save(patch) {
    for (let i = 0; i < 3; i++) {
      try { await Store.update("players", { id: me.id }, patch); return; } catch (e) { await new Promise((r) => setTimeout(r, 700)); }
    }
  }

  async function solved(qid, opts) {
    const R = roomState; if (!R) return;
    const { patch, pts, earned } = Game.correctPatch(me, lab, R.sec, qid, { skip: opts && opts.skip, powerupsOn: S.session.powerups });
    Object.assign(me, patch);
    R.answers = Object.assign({}, me.answers);
    if (pts) toast(`+${pts} points`, "good");
    if (earned) toast(`Power-up earned: ${Game.POWERS[earned].name}!`, "power");
    drawQuestions();
    updateRoomLive(myTeam(), R.sec);
    updatePoints();
    await save(patch);
  }
  function missed(qid) { const p = Game.missPatch(me, qid); Object.assign(me, p); drawPowers(); save(p); }
  function hinted(qid) { const p = Game.hintPatch(me, qid); if (!p) return; Object.assign(me, p); updatePoints(); toast(`−${Game.PTS.hint} points for the hint`); save(p); }

  function drawPowers() {
    const R = roomState; if (!R) return;
    const t0 = myTeam();
    const sig = JSON.stringify([me.streak || 0, me.powerups || [], me.double_left || 0, !!(t0 && t0.shield), !!S.session.powerups]);
    if (R.powSig === sig) return;
    R.powSig = sig;
    R.powers.innerHTML = "";
    const streak = me.streak || 0;
    if (S.session.powerups) {
      R.powers.append(h("div", { class: "streak", title: "Get 3 right in a row on the first try to earn a power-up" },
        Array.from({ length: Game.PTS.streakFor }, (_, i) => h("span", { class: "pip" + (i < streak ? " on" : "") }))));
      const held = me.powerups || [];
      for (let i = 0; i < Game.PTS.maxHeld; i++) {
        const type = held[i];
        if (!type) { R.powers.append(h("span", { class: "pslot empty", title: "Empty power-up slot" })); continue; }
        const P = Game.POWERS[type];
        R.powers.append(h("button", { class: "pslot", type: "button", title: P.desc, onclick: () => usePower(type) },
          h("span", { class: "pslot-icon", text: P.icon }), h("span", { class: "pslot-name", text: P.name })));
      }
    }
    if ((me.double_left || 0) > 0) R.powers.append(h("span", { class: "badge-dbl", text: `×2 · ${me.double_left} left` }));
    const t = myTeam(); if (t && t.shield) R.powers.append(h("span", { class: "badge-shield", text: "⛨ Shield up" }));
  }

  async function usePower(type) {
    const P = Game.POWERS[type];
    if (type === "skip") {
      if (!roomState || !roomState.active || (me.done_section ?? -1) >= roomState.sec) return toast("Nothing to skip right now.");
      await Game.usePower(Store, me, myTeam(), "skip");
      roomState.active._skip();
      drawPowers();
      return;
    }
    if (!P.target) { const r = await Game.usePower(Store, me, myTeam(), type); toast(r.msg, "power"); drawPowers(); return; }
    // pick a target
    const others = Game.rankTeams(S.teams, S.players).filter((x) => x.team.id !== me.team_id && x.members.length && x.team.section < lab.rooms.length);
    if (!others.length) return toast("No one to target right now.");
    const veil = h("div", { class: "modal-veil", onclick: (e) => { if (e.target === veil) veil.remove(); } },
      h("div", { class: "modal" },
        h("p", { class: "eyebrow", text: P.name }),
        h("h2", { class: "wait-title", text: `Who do you want to ${type === "freeze" ? "freeze" : "rewind"}?` }),
        h("div", { class: "targets" }, others.map((x) => h("button", { class: "target", type: "button", onclick: async () => {
          veil.remove();
          const r = await Game.usePower(Store, me, myTeam(), type, x.team);
          toast(r.msg, "power"); drawPowers();
        } }, h("span", { class: "target-name", text: x.team.name }), h("span", { class: "muted", text: `Room ${ROMAN[x.team.section]} · ${x.score} pts` })))),
        h("button", { class: "btn btn-quiet", type: "button", text: "Cancel", onclick: () => veil.remove() })));
    document.body.append(veil);
  }

  let freezeTimer = null;
  function updateRoomLive(team, sec) {
    const R = roomState; if (!R || !team) return;
    // Teacher turned Simplify on/off for this student: redraw the questions so the button shows up now
    const cs = canSimplify();
    if (R.canSimp === undefined) R.canSimp = cs;
    else if (R.canSimp !== cs) { R.canSimp = cs; drawQuestions(); }
    updatePoints();
    drawPowers();
    const list = mates();
    const dotSig = JSON.stringify(list.map((p) => [p.id, p.name, (p.done_section ?? -1) >= sec]));
    if (R.dotSig !== dotSig) { R.dotSig = dotSig; R.dots.innerHTML = "";
    if (!solo()) list.forEach((p) => R.dots.append(h("span", { class: "mate" + ((p.done_section ?? -1) >= sec ? " clear" : ""), title: p.name },
      h("span", { class: "mate-dot" }), h("span", { text: p.id === me.id ? "You" : p.is_bot ? p.name : first(p.name) }))));
    }
    if (team.hint && R.hintSig === team.hint) { /* unchanged */ }
    else if (team.hint) { R.hint.hidden = false; R.hint.innerHTML = ""; R.hint.append(h("span", { class: "eyebrow", text: "Hint from your teacher" }), h("p", { text: team.hint })); R.hintSig = team.hint; }
    else { R.hint.hidden = true; R.hintSig = null; }
    const iDone = (me.done_section ?? -1) >= sec;
    if (iDone && !solo()) {
      const left = list.filter((p) => (p.done_section ?? -1) < sec);
      const waitSig = left.map((p) => p.id).join();
      if (R.waitSig !== waitSig || R.wait.hidden) { R.waitSig = waitSig;
      R.wait.hidden = false; R.wait.innerHTML = "";
      R.wait.append(
        h("p", { class: "eyebrow", text: "Room cleared" }),
        h("h2", { class: "wait-title", text: left.length ? "Waiting on your team" : "Opening the next room…" }),
        left.length ? h("ul", { class: "waiting-on" }, left.map((p) => h("li", { text: p.name }))) : "",
        left.length ? h("p", { class: "muted", text: "Go help them out loud. Explain why, don't just tell them the answer." }) : ""); }
      R.qcol.classList.add("dim");
    } else { R.wait.hidden = true; R.waitSig = null; R.qcol.classList.remove("dim"); }
    // freeze veil
    clearInterval(freezeTimer);
    const drawFreeze = () => {
      const t = myTeam();
      const left = t && t.frozen_until ? Math.ceil((new Date(t.frozen_until).getTime() - Date.now()) / 1000) : 0;
      if (left > 0) { R.freeze.hidden = false; R.freeze.innerHTML = ""; R.freeze.append(h("span", { class: "freeze-icon", text: "❄" }), h("p", { class: "freeze-title", text: "Frozen" }), h("p", { class: "muted", text: `${left}s · keep reading while you wait` })); }
      else { R.freeze.hidden = true; clearInterval(freezeTimer); }
    };
    drawFreeze();
    if (!R.freeze.hidden) freezeTimer = setInterval(drawFreeze, 500);
  }

  function unlockFx(eyebrow, title, sub) {
    const fx = h("div", { class: "unlock-fx" },
      h("div", { class: "unlock-ring" }),
      h("p", { class: "eyebrow", text: eyebrow }),
      h("h2", { class: "display", text: title }),
      sub ? h("p", { class: "lede", text: sub }) : "");
    document.body.append(fx);
    setTimeout(() => fx.classList.add("out"), 1900);
    setTimeout(() => fx.remove(), 2600);
  }

  // ---------- Exit ticket ----------
  function exitView(team) {
    const key = "exit" + team.id;
    if (viewKey === key) return;
    const wasRoom = viewKey.startsWith("room");
    viewKey = key; roomState = null;
    app.innerHTML = "";
    window.scrollTo(0, 0);
    if (!lab.exit || !lab.exit.length) { saveExit({}); return; }
    const exitCtx = (i, simplified) => ({ exit: true, seed: me.id, reading: { sents: [], roomEl: document.body }, canSimplify: canSimplify(), simplified,
      onSimplify: (qid, oldCard) => { const n = renderQuestion(lab.exit[i], exitCtx(i, true), i + 1); cards[i] = n; oldCard.replaceWith(n.el); } });
    const cards = lab.exit.map((q, i) => renderQuestion(q, exitCtx(i, false), i + 1));
    const err = h("p", { class: "form-err" });
    const btn = h("button", { class: "btn btn-gold btn-lg", type: "button", text: "Submit exit ticket" });
    btn.addEventListener("click", async () => {
      const vals = {}; let missing = false;
      lab.exit.forEach((q, i) => { const v = cards[i].value(); if (!v || (v.text !== undefined && !v.text)) missing = true; vals[q.id] = v; });
      if (missing) { err.textContent = "Answer every question before you submit."; return; }
      btn.disabled = true; err.textContent = "";
      try { await saveExit(vals); } catch (e) { err.textContent = "Couldn't save. Try again."; btn.disabled = false; }
    });
    app.append(topbar(team), h("main", { class: "stage narrow" },
      h("p", { class: "eyebrow", text: (solo() ? "You escaped" : "Your team escaped") + " · Final step" }),
      h("h1", { class: "display", text: "Exit ticket" }),
      h("p", { class: "lede", text: "This one is just you. No help from anyone." }),
      h("div", { class: "exit-list" }, cards.map((c) => c.el)), err, btn));
    if (wasRoom) unlockFx("All rooms cleared", "Escaped");
  }
  async function saveExit(vals) {
    await Store.update("players", { id: me.id }, { exit: vals, exit_done: true });
    me.exit_done = true; me.exit = vals; viewKey = ""; render();
  }

  const ordinal = (n) => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || "th");
  function standing(team) {
    const ranked = Game.rankTeams(S.teams, S.players.filter((p) => p.team_id));
    const i = ranked.findIndex((x) => x.team.id === team.id);
    return { place: i + 1, of: ranked.length, score: i >= 0 ? ranked[i].score : 0, bonus: i >= 0 ? ranked[i].bonus : 0 };
  }

  function finishedView(team) {
    const st = standing(team);
    const key = "fin" + team.id + st.place + st.score;
    if (viewKey === key) return; viewKey = key;
    app.innerHTML = "";
    app.append(topbar(team), h("main", { class: "stage center" }, h("div", { class: "hold" },
      h("p", { class: "eyebrow", text: "Complete · Exit ticket is in" }),
      h("h1", { class: "display xl", text: ordinal(st.place) }),
      h("p", { class: "lede", text: solo() ? `You're in ${ordinal(st.place)} place right now with ${st.score} points.` : `${team.name} is in ${ordinal(st.place)} place right now with ${st.score} points.` }),
      st.bonus ? h("p", { class: "muted", text: `Includes a +${st.bonus} finish bonus.` }) : "",
      h("p", { class: "muted", text: `Your points: ${me.score || 0}` }),
      pdfButton(team, st),
      h("div", {}, h("button", { class: "btn btn-ghost", type: "button", style: "margin-top:14px", text: "Back to home", onclick: goHome })))));
  }
  function pdfButton(team, st) {
    if (!me.exit_done || !window.Report) return "";
    return h("button", { class: "btn btn-gold", type: "button", style: "margin-top:22px", text: "Download my results (PDF)", onclick: () =>
      Report.download({ lab, player: me, teamName: team ? team.name : "", place: st ? ordinal(st.place) : null, mode: S.session.mode, code: S.session.code }) });
  }

  function endedView(team) {
    const key = "ended";
    if (viewKey === key) return; viewKey = key;
    Store.tab.del(SAVE);
    app.innerHTML = "";
    const st = team ? standing(team) : null;
    app.append(topbar(team), h("main", { class: "stage center" }, h("div", { class: "hold" },
      h("p", { class: "eyebrow", text: "Game over" }),
      h("h1", { class: "display", text: st ? `${solo() ? "You" : team.name} finished ${ordinal(st.place)}` : "Thanks for playing" }),
      h("p", { class: "lede", text: `Your points: ${me.score || 0}` }),
      pdfButton(team, st),
      h("div", {}, h("button", { class: "btn btn-ghost", type: "button", style: "margin-top:14px", text: "Back to home", onclick: goHome })))));
  }

  // ---------- Boot ----------
  async function boot() {
    if (Store.mode === "demo") document.body.append(h("div", { class: "demo-flag", text: "Demo mode · add Supabase keys in config.js to go live" }));
    const params = new URLSearchParams(location.search);
    Store.local.del(SAVE); // clean up the old always-remember version
    const saved = Store.tab.get(SAVE);
    const urlCode = (params.get("code") || "").toUpperCase();
    if (saved && (!urlCode || urlCode === saved.code)) {
      try {
        const rows = await Store.list("players", { id: saved.playerId });
        const s = await Store.list("sessions", { id: saved.sessionId }, "id,status");
        if (rows[0] && !rows[0].kicked && s[0] && s[0].status !== "ended") return start(saved.sessionId, saved.playerId);
      } catch (e) {}
      Store.tab.del(SAVE);
    }
    joinView({ code: urlCode });
  }
  document.body.append(h("div", { class: "pause-veil" }, h("div", {}, h("p", { class: "eyebrow", text: "Paused" }), h("h2", { class: "display", text: "Eyes up front" }))));
  boot();
})();
