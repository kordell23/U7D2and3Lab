(function () {
  const { h, ROMAN } = UI;
  const app = document.getElementById("app");
  const SAVE = "teamlab_host";
  const GEMS = ["Onyx", "Ivory", "Gold", "Sapphire", "Emerald", "Ruby", "Pearl", "Bronze", "Silver", "Jade"];

  let S = null, lab = null, stopWatch = null, sessionId = null;
  let selected = null;     // player id picked for click-to-move
  let teamSize = 3;
  let tab = "board";       // board | results
  let renderQueued = false;
  let dragging = false;
  let lastDone = -1;

  // ---------- Start screen ----------
  function startView(err) {
    app.innerHTML = "";
    const labIds = Object.keys(window.LABS);
    const pick = h("select", { class: "field" }, labIds.map((id) => h("option", { value: id, text: window.LABS[id].title })));
    const code = h("input", { class: "field field-code", maxlength: "5", placeholder: "CODE" });
    code.addEventListener("input", () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); });
    const msg = h("p", { class: "form-err", text: err || "" });
    app.append(h("main", { class: "stage center" }, h("div", { class: "host-start" },
      h("p", { class: "eyebrow", text: "Host console" }),
      h("h1", { class: "display xl", text: "Team Learning Lab" }),
      h("div", { class: "rule" }),
      h("label", { class: "lbl" }, "Lab", pick),
      h("button", { class: "btn btn-gold btn-lg", text: "Host new game", onclick: async (e) => {
        e.target.disabled = true;
        try { const s = await Store.createSession(pick.value); open(s.id); }
        catch (x) { console.error(x); msg.textContent = "Couldn't create a game. Check your Supabase keys and that you ran setup.sql."; e.target.disabled = false; }
      } }),
      h("div", { class: "or" }, h("span", { text: "or reopen a game" })),
      h("div", { class: "row" }, code, h("button", { class: "btn btn-ghost", text: "Open", onclick: async () => {
        const s = await Store.sessionByCode(code.value); if (!s) { msg.textContent = "No game with that code."; return; } open(s.id);
      } })),
      msg)));
  }

  function open(id) {
    sessionId = id; Store.local.set(SAVE, { sessionId: id });
    if (stopWatch) stopWatch();
    const refresh = async () => {
      try {
        S = await Store.snapshot(id);
        if (!S.session) { Store.local.del(SAVE); return startView("That game no longer exists."); }
        lab = window.LABS[S.session.lab_id];
        // The host is the reliable "advancer" for every team.
        if (S.session.status === "running") {
          for (const t of S.teams) {
            const m = S.players.filter((p) => p.team_id === t.id);
            if (await Store.tryAdvance(t, m, lab.rooms.length)) return; // watch will refresh
          }
        }
        queueRender();
      } catch (e) { console.error(e); }
    };
    stopWatch = Store.watch(id, refresh);
    refresh();
  }
  function queueRender() {
    if (renderQueued) return; renderQueued = true;
    requestAnimationFrame(() => { renderQueued = false; render(); });
  }

  // ---------- Actions ----------
  const setStatus = (status) => Store.update("sessions", { id: sessionId }, { status });
  async function addTeam() {
    const idx = S.teams.length ? Math.max(...S.teams.map((t) => t.idx)) + 1 : 0;
    await Store.insert("teams", { session_id: sessionId, name: GEMS[idx % GEMS.length] + (idx >= GEMS.length ? " " + (Math.floor(idx / GEMS.length) + 1) : ""), idx, section: 0 });
  }
  async function movePlayer(pid, teamId) {
    selected = null;
    const p = S.players.find((x) => x.id === pid); if (!p || p.team_id === teamId) return queueRender();
    // Moving mid-game: the student works on the new team's current room.
    await Store.update("players", { id: pid }, { team_id: teamId });
  }
  async function autoAssign() {
    const size = Math.max(2, teamSize);
    const pool = UI.shuffle(S.players.filter((p) => !p.team_id).map((p) => p.id), String(Date.now()));
    if (!pool.length) return;
    let teams = S.teams.slice();
    if (!teams.length) {
      const need = Math.max(1, Math.round(pool.length / size));
      for (let i = 0; i < need; i++) {
        teams.push(await Store.insert("teams", { session_id: sessionId, name: GEMS[i % GEMS.length], idx: i, section: 0 }));
      }
    }
    const counts = new Map(teams.map((t) => [t.id, S.players.filter((p) => p.team_id === t.id).length]));
    for (const pid of pool) {
      const t = teams.slice().sort((a, b) => counts.get(a.id) - counts.get(b.id))[0];
      counts.set(t.id, counts.get(t.id) + 1);
      await Store.update("players", { id: pid }, { team_id: t.id });
    }
  }
  async function clearTeams() {
    if (!confirm("Remove all teams and put everyone back in the waiting pool?")) return;
    for (const p of S.players) if (p.team_id) await Store.update("players", { id: p.id }, { team_id: null });
    for (const t of S.teams) await Store.remove("teams", { id: t.id });
  }
  async function deleteTeam(t) {
    for (const p of S.players.filter((p) => p.team_id === t.id)) await Store.update("players", { id: p.id }, { team_id: null });
    await Store.remove("teams", { id: t.id });
  }
  async function kick(p) {
    if (!confirm(`Remove ${p.name} from the game?`)) return;
    await Store.update("players", { id: p.id }, { kicked: true, team_id: null });
  }
  async function forceUnlock(t) {
    const next = t.section + 1; const patch = { section: next, hint: null };
    if (next >= lab.rooms.length) patch.finished_at = Store.nowIso();
    await Store.update("teams", { id: t.id, section: t.section }, patch);
  }
  async function sendHint(t, text) { await Store.update("teams", { id: t.id }, { hint: text || null }); }

  // ---------- Render ----------
  function render() {
    if (!S) return;
    const s = S.session;
    const keepFocus = document.activeElement && document.activeElement.dataset.keep;
    if (keepFocus || dragging) return; // don't wipe a hint being typed or a drag in progress
    app.innerHTML = "";
    document.body.classList.toggle("live", s.status !== "lobby" || tab === "results");
    const nDone = S.teams.filter((t) => t.finished_at).length;
    if (window.FX && nDone > lastDone && lastDone >= 0) FX.surge(2600);
    lastDone = nDone;
    const joinUrl = location.origin + location.pathname.replace(/host(\.html)?$/, "");
    const statusLabel = { lobby: "Lobby", running: "Live", paused: "Paused", ended: "Ended" }[s.status];

    const controls = h("div", { class: "controls" });
    if (s.status === "lobby") {
      controls.append(h("button", { class: "btn btn-gold", text: "Start lab", onclick: () => {
        const teamed = S.players.filter((p) => p.team_id).length;
        if (!teamed) return alertLine("Put students on teams first.");
        const loose = S.players.length - teamed;
        if (loose && !confirm(`${loose} student${loose > 1 ? "s are" : " is"} not on a team yet. Start anyway?`)) return;
        setStatus("running");
      } }));
    }
    if (s.status === "running") controls.append(h("button", { class: "btn btn-ghost", text: "Pause all", onclick: () => setStatus("paused") }));
    if (s.status === "paused") controls.append(h("button", { class: "btn btn-gold", text: "Resume", onclick: () => setStatus("running") }));
    if (s.status !== "ended") controls.append(h("button", { class: "btn btn-quiet", text: "End game", onclick: () => { if (confirm("End the game for everyone?")) { setStatus("ended"); tab = "results"; } } }));
    controls.append(h("button", { class: "btn btn-quiet", text: tab === "board" ? "Results" : "Board", onclick: () => { tab = tab === "board" ? "results" : "board"; queueRender(); } }));
    controls.append(h("button", { class: "btn btn-quiet", text: "New game", onclick: () => { if (confirm("Leave this game and start a new one?")) { Store.local.del(SAVE); if (stopWatch) stopWatch(); startView(); } } }));

    app.append(h("header", { class: "hostbar" },
      h("div", { class: "brand" }, h("span", { class: "brand-mark", text: "TL" }), h("div", {}, h("span", { class: "brand-name", text: lab.title }), h("span", { class: "brand-sub", text: lab.subtitle }))),
      h("div", { class: "status s-" + s.status }, h("span", { class: "status-dot" }), statusLabel),
      controls));
    if (Store.mode === "demo") app.append(h("div", { class: "demo-flag inline", text: "Demo mode · only works in this browser. Add Supabase keys in js/config.js to go live." }));
    app.append(h("div", { class: "host-alert", id: "hostAlert" }));

    if (tab === "results") return app.append(resultsView());

    // Join hero
    if (s.status !== "ended") {
      app.append(h("section", { class: "join-hero" + (s.status === "lobby" ? "" : " compact") },
        h("div", {}, h("p", { class: "eyebrow", text: "Join at" }), h("p", { class: "join-url", text: joinUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") })),
        h("div", { class: "code-block" }, h("p", { class: "eyebrow", text: "Game code" }), h("p", { class: "big-code", text: s.code })),
        h("div", { class: "count" }, h("p", { class: "eyebrow", text: "Students" }), h("p", { class: "big-num", text: String(S.players.length) }))));
    }

    // Pool
    const pool = S.players.filter((p) => !p.team_id);
    const poolEl = dropZone(null, h("section", { class: "pool" },
      h("div", { class: "pool-head" },
        h("p", { class: "eyebrow", text: `Not on a team · ${pool.length}` }),
        h("div", { class: "row" },
          h("label", { class: "inline-lbl" }, "Team size",
            h("select", { class: "field sm", onchange: (e) => { teamSize = +e.target.value; } }, [2, 3, 4, 5].map((n) => h("option", { value: n, text: n, selected: n === teamSize })))),
          h("button", { class: "btn btn-ghost sm", text: "Auto-assign", onclick: autoAssign }),
          h("button", { class: "btn btn-ghost sm", text: "+ Team", onclick: addTeam }),
          S.teams.length && s.status === "lobby" ? h("button", { class: "btn btn-quiet sm", text: "Clear teams", onclick: clearTeams }) : "")),
      h("div", { class: "chips" }, pool.length ? pool.map((p) => chip(p, null)) : h("p", { class: "muted", text: s.status === "lobby" ? "Students appear here as they join." : "Everyone is on a team." }))));
    app.append(poolEl);

    // Teams
    const finished = S.teams.filter((t) => t.finished_at).sort((a, b) => (a.finished_at < b.finished_at ? -1 : 1));
    const grid = h("section", { class: "teams" });
    S.teams.forEach((t) => grid.append(teamCard(t, finished.findIndex((f) => f.id === t.id) + 1)));
    if (!S.teams.length) grid.append(h("p", { class: "muted pad", text: "No teams yet. Use Auto-assign or + Team, then drag students in." }));
    app.append(grid);
  }

  function alertLine(text) { const a = document.getElementById("hostAlert"); if (a) { a.textContent = text; setTimeout(() => (a.textContent = ""), 3000); } }

  function dropZone(teamId, el) {
    el.addEventListener("dragover", (e) => { e.preventDefault(); el.classList.add("over"); });
    el.addEventListener("dragleave", () => el.classList.remove("over"));
    el.addEventListener("drop", (e) => { e.preventDefault(); el.classList.remove("over"); const pid = e.dataTransfer.getData("text/plain"); if (pid) movePlayer(pid, teamId); });
    el.addEventListener("click", (e) => { if (selected && !e.target.closest(".chip, button, input, select")) movePlayer(selected, teamId); });
    if (selected) el.classList.add("droppable");
    return el;
  }

  function chip(p, team) {
    const sec = team ? team.section : -1;
    const clear = team && S.session.status !== "lobby" && sec < lab.rooms.length && (p.done_section ?? -1) >= sec;
    const out = team && sec >= lab.rooms.length;
    const el = h("div", { class: "chip" + (selected === p.id ? " sel" : "") + (clear ? " clear" : "") + (out && p.exit_done ? " clear" : ""), draggable: "true", title: "Drag to a team, or click then click a team" },
      h("span", { class: "chip-dot" }),
      h("span", { class: "chip-name", text: p.name }),
      out ? h("span", { class: "chip-tag", text: p.exit_done ? "Ticket in" : "Exit ticket" }) : "",
      h("button", { class: "chip-x", type: "button", "aria-label": "Remove " + p.name, text: "×", onclick: (e) => { e.stopPropagation(); kick(p); } }));
    el.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", p.id); el.classList.add("dragging"); dragging = true; });
    el.addEventListener("dragend", () => { dragging = false; queueRender(); });
    el.addEventListener("click", (e) => { e.stopPropagation(); selected = selected === p.id ? null : p.id; queueRender(); });
    return el;
  }

  function teamCard(t, place) {
    const members = S.players.filter((p) => p.team_id === t.id);
    const N = lab.rooms.length;
    const s = S.session.status;
    const done = t.section >= N;
    const cleared = members.filter((p) => (p.done_section ?? -1) >= t.section).length;
    const pct = done ? 100 : Math.round(((t.section + (members.length ? cleared / members.length : 0)) / N) * 100);
    const waiting = done ? [] : members.filter((p) => (p.done_section ?? -1) < t.section);

    const hintInput = h("input", { class: "field sm", placeholder: "Type a hint for this team", "data-keep": "1", value: "" });
    const hintRow = s === "running" && !done ? h("div", { class: "hint-row" }, hintInput,
      h("button", { class: "btn btn-ghost sm", text: "Send", onclick: () => { const v = hintInput.value.trim(); if (v) { hintInput.blur(); sendHint(t, v); } } }),
      t.hint ? h("button", { class: "btn btn-quiet sm", text: "Clear hint", onclick: () => sendHint(t, null) }) : "") : "";
    hintInput.addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.nextSibling.click(); if (e.key === "Escape") { hintInput.value = ""; hintInput.blur(); queueRender(); } });
    hintInput.addEventListener("blur", () => setTimeout(queueRender, 50));

    const card = h("article", { class: "team" + (done ? " team-done" : "") },
      h("div", { class: "team-head" },
        h("div", { class: "team-name" }, h("span", { class: "gem g" + (t.idx % 10) }), h("h2", { text: t.name })),
        place ? h("span", { class: "place", text: ["", "1st", "2nd", "3rd"][place] || place + "th" }) : h("span", { class: "room-now", text: s === "lobby" ? `${members.length} student${members.length === 1 ? "" : "s"}` : done ? "Escaped" : `Room ${ROMAN[t.section]} · ${lab.rooms[t.section].title}` })),
      s !== "lobby" ? h("div", { class: "track" }, Array.from({ length: N }, (_, i) => h("span", { class: "seg" + (i < t.section || done ? " full" : i === t.section ? " part" : "") , style: i === t.section && !done ? `--p:${members.length ? cleared / members.length : 0}` : null }))) : "",
      s !== "lobby" && !done && waiting.length ? h("p", { class: "waiting-line" }, h("span", { class: "muted", text: "Waiting on " }), waiting.map((p) => p.name).join(", ")) : "",
      t.hint && !done ? h("p", { class: "hint-sent", text: "Hint sent: " + t.hint }) : "",
      h("div", { class: "chips" }, members.map((p) => chip(p, t))),
      hintRow,
      h("div", { class: "team-foot" },
        s !== "lobby" && !done ? h("button", { class: "btn btn-quiet sm", text: "Unlock next room", onclick: () => { if (confirm(`Skip ${t.name} ahead to the next room?`)) forceUnlock(t); } }) : "",
        s === "lobby" ? h("button", { class: "btn btn-quiet sm", text: "Delete team", onclick: () => deleteTeam(t) }) : "",
        h("span", { class: "pct", text: s === "lobby" ? "" : pct + "%" })));
    return dropZone(t.id, card);
  }

  // ---------- Results ----------
  function resultsView() {
    const finished = S.teams.filter((t) => t.finished_at).sort((a, b) => (a.finished_at < b.finished_at ? -1 : 1));
    const rest = S.teams.filter((t) => !t.finished_at).sort((a, b) => b.section - a.section);
    const ranking = finished.concat(rest);
    const teamName = (id) => (S.teams.find((t) => t.id === id) || {}).name || "—";
    const mcs = lab.exit.filter((q) => q.type === "mc");
    const resp = lab.exit.filter((q) => q.type === "response");

    const table = h("table", { class: "results" },
      h("thead", {}, h("tr", {}, h("th", { text: "Student" }), h("th", { text: "Team" }), mcs.map((q, i) => h("th", { text: "Q" + (lab.exit.indexOf(q) + 1) })), h("th", { text: "Score" }), resp.map((q) => h("th", { class: "wide", text: "Q" + (lab.exit.indexOf(q) + 1) + " response" })))),
      h("tbody", {}, S.players.slice().sort((a, b) => a.name.localeCompare(b.name)).map((p) => {
        const ex = p.exit || {};
        const score = mcs.filter((q) => ex[q.id] && ex[q.id].correct).length;
        return h("tr", {},
          h("td", { text: p.name }), h("td", { text: teamName(p.team_id) }),
          mcs.map((q) => h("td", { class: ex[q.id] ? (ex[q.id].correct ? "ok" : "no") : "", text: ex[q.id] ? (ex[q.id].correct ? "✓" : "✗") : "—" })),
          h("td", { text: p.exit_done ? `${score}/${mcs.length}` : "Not done" }),
          resp.map((q) => h("td", { class: "wide", text: ex[q.id] ? ex[q.id].text : "" })));
      })));

    const csv = () => {
      const rows = [["Student", "Team", ...mcs.map((q) => "Q" + (lab.exit.indexOf(q) + 1)), "Score", ...resp.map((q) => "Q" + (lab.exit.indexOf(q) + 1) + " response")]];
      S.players.forEach((p) => {
        const ex = p.exit || {};
        rows.push([p.name, teamName(p.team_id), ...mcs.map((q) => (ex[q.id] ? (ex[q.id].correct ? "Correct" : "Wrong: " + ex[q.id].choice) : "")), p.exit_done ? mcs.filter((q) => ex[q.id] && ex[q.id].correct).length + "/" + mcs.length : "Not done", ...resp.map((q) => (ex[q.id] ? ex[q.id].text : ""))]);
      });
      const text = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n");
      const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "text/csv" })), download: `${lab.id}-${S.session.code}.csv` });
      document.body.append(a); a.click(); a.remove();
    };

    return h("section", { class: "results-wrap" },
      h("div", { class: "podium" }, ranking.map((t, i) => h("div", { class: "pod" + (t.finished_at ? "" : " unfinished") },
        h("span", { class: "pod-n", text: t.finished_at ? String(i + 1) : "—" }),
        h("span", { class: "gem g" + (t.idx % 10) }),
        h("span", { class: "pod-name", text: t.name }),
        h("span", { class: "muted", text: t.finished_at ? "Escaped" : `Reached Room ${ROMAN[Math.min(t.section, lab.rooms.length - 1)]}` })))),
      h("div", { class: "results-head" }, h("h2", { class: "display sm", text: "Exit tickets" }), h("button", { class: "btn btn-ghost sm", text: "Download spreadsheet (.csv)", onclick: csv })),
      h("div", { class: "table-wrap" }, table));
  }

  // ---------- Teacher PIN ----------
  const PIN_KEY = "teamlab_pin_ok";
  async function sha(t) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  function pinView() {
    app.innerHTML = "";
    const input = h("input", { class: "field field-code", type: "password", inputmode: "numeric", maxlength: "12", placeholder: "PIN", autocomplete: "off" });
    const msg = h("p", { class: "form-err" });
    const form = h("form", { class: "host-start", onsubmit: async (e) => {
      e.preventDefault();
      if ((await sha(input.value.trim())) === window.LAB_CONFIG.HOST_PIN_HASH) { Store.local.set(PIN_KEY, window.LAB_CONFIG.HOST_PIN_HASH); boot(); }
      else { msg.textContent = "Wrong PIN."; input.value = ""; input.focus(); }
    } },
      h("p", { class: "eyebrow", text: "Teachers only" }),
      h("h1", { class: "display", text: "Host console" }),
      h("div", { class: "rule" }),
      h("label", { class: "lbl" }, "Teacher PIN", input), msg,
      h("button", { class: "btn btn-gold btn-lg", type: "submit", text: "Unlock" }),
      h("p", { class: "muted", style: "margin-top:18px;font-size:14px" }, "Students: go back to the main page to join."));
    app.append(h("main", { class: "stage center" }, form));
    input.focus();
  }

  // ---------- Boot ----------
  function boot() {
    const need = window.LAB_CONFIG && window.LAB_CONFIG.HOST_PIN_HASH;
    if (need && Store.local.get(PIN_KEY) !== window.LAB_CONFIG.HOST_PIN_HASH) return pinView();
    const saved = Store.local.get(SAVE);
    if (saved && saved.sessionId) open(saved.sessionId); else startView();
  }
  boot();
})();
