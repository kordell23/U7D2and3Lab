// Data layer. Uses Supabase when configured, otherwise a local demo store
// (localStorage + BroadcastChannel) so the whole thing can be previewed in one browser.
(function () {
  const cfg = window.LAB_CONFIG || {};
  const useSupabase = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);

  const SESSION_COLS = "id,code,lab_id,status,mode,team_count,powerups,scare,scare_plan,scare_at,teacher_id,simplify,created_at";
  const uid = () =>
    (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const nowIso = () => new Date().toISOString();
  const matches = (row, m) => Object.keys(m || {}).every((k) => row[k] === m[k]);

  // ---------- Local demo driver ----------
  function localDriver() {
    const KEY = "teamlab_demo_db";
    let chan = null;
    try { chan = new BroadcastChannel("teamlab_demo"); } catch (e) {}
    const listeners = new Set();
    const read = () => {
      let db;
      try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
      db = db || {};
      ["sessions", "teams", "players", "labs", "teachers"].forEach((t) => { db[t] = db[t] || []; });
      return db;
    };
    const write = (db) => {
      try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
      if (chan) chan.postMessage("change");
      listeners.forEach((fn) => fn());
    };
    if (chan) chan.onmessage = () => listeners.forEach((fn) => fn());
    window.addEventListener("storage", (e) => { if (e.key === KEY) listeners.forEach((fn) => fn()); });

    return {
      mode: "demo",
      async list(table, m) { return JSON.parse(JSON.stringify(read()[table].filter((r) => matches(r, m)))); },
      async insert(table, row) {
        const db = read();
        const full = Object.assign({ id: uid(), created_at: nowIso() }, row);
        if (table === "sessions" && db.sessions.some((s) => s.code === full.code)) throw new Error("duplicate code");
        db[table].push(full); write(db); return full;
      },
      async update(table, m, patch) {
        const db = read(); const out = [];
        db[table].forEach((r) => { if (matches(r, m)) { Object.assign(r, patch); out.push(r); } });
        write(db); return out;
      },
      async remove(table, m) {
        const db = read(); db[table] = db[table].filter((r) => !matches(r, m)); write(db);
      },
      async recent(sinceIso, teacherId) {
        return read().sessions.filter((x) => x.created_at >= sinceIso && (!teacherId || x.teacher_id === teacherId))
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 40).map((x) => { const y = Object.assign({}, x); delete y.lab; return y; });
      },
      watch(sessionId, cb) {
        let t = null; const fn = () => { clearTimeout(t); t = setTimeout(cb, 60); };
        listeners.add(fn); return () => listeners.delete(fn);
      },
    };
  }

  // ---------- Supabase driver ----------
  function supaDriver() {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
    });
    const chk = (res) => { if (res.error) throw res.error; return res.data; };
    return {
      mode: "live",
      async list(table, m, cols) {
        const r = await sb.from(table).select(cols || "*").match(m || {});
        // If the database is missing a newer column (update SQL not run yet), fall back to everything that exists.
        if (r.error && cols && /column/i.test(r.error.message || "")) return chk(await sb.from(table).select("*").match(m || {}));
        return chk(r);
      },
      async recent(sinceIso, teacherId) {
        let q = sb.from("sessions").select(SESSION_COLS).gte("created_at", sinceIso);
        if (teacherId) q = q.eq("teacher_id", teacherId);
        let r = await q.order("created_at", { ascending: false }).limit(60);
        if (r.error && /column/i.test(r.error.message || "")) r = await sb.from("sessions").select("id,code,lab_id,status,mode,created_at").gte("created_at", sinceIso).order("created_at", { ascending: false }).limit(60);
        return chk(r);
      },
      async insert(table, row) {
        const r = await sb.from(table).insert(row).select().single();
        if (r.error && table === "sessions" && /column/i.test(r.error.message || "")) {
          const copy = Object.assign({}, row); delete copy.scare; delete copy.teacher_id; delete copy.simplify; return chk(await sb.from(table).insert(copy).select().single());
        }
        return chk(r);
      },
      async update(table, m, patch) { return chk(await sb.from(table).update(patch).match(m).select()); },
      async remove(table, m) { chk(await sb.from(table).delete().match(m)); },
      watch(sessionId, cb, opts) {
        const always = opts && opts.alwaysPoll;
        let t = null; let live = false;
        const fire = () => { clearTimeout(t); t = setTimeout(cb, 120); };
        const ch = sb.channel("lab-" + sessionId + "-" + Math.random().toString(36).slice(2, 7));
        ["teams", "players"].forEach((table) =>
          ch.on("postgres_changes", { event: "*", schema: "public", table, filter: "session_id=eq." + sessionId }, fire));
        ch.on("postgres_changes", { event: "*", schema: "public", table: "sessions", filter: "id=eq." + sessionId }, fire);
        ch.subscribe((status) => { live = status === "SUBSCRIBED"; if (live) cb(); });
        // Safety net: the host always polls every 3s; students poll fast only if live updates are blocked.
        let n = 0;
        const poll = setInterval(() => { n++; if (always || !live || n % 4 === 0) cb(); }, 3000);
        // Catch up right away when the tab/window comes back into view.
        const vis = () => { if (!document.hidden) cb(); };
        document.addEventListener("visibilitychange", vis);
        window.addEventListener("focus", vis);
        return () => { clearInterval(poll); sb.removeChannel(ch); document.removeEventListener("visibilitychange", vis); window.removeEventListener("focus", vis); };
      },
    };
  }

  const driver = useSupabase ? supaDriver() : localDriver();

  // ---------- Shared helpers ----------
  const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const makeCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");

  const Store = {
    mode: driver.mode,
    uid,
    nowIso,
    ...driver,

    async createSession(opts) {
      for (let i = 0; i < 8; i++) {
        try {
          return await driver.insert("sessions", { code: makeCode(), status: "lobby", lab_id: opts.labId, lab: opts.lab, mode: opts.mode, team_count: opts.teamCount, powerups: opts.powerups, scare: !!opts.scare, teacher_id: opts.teacherId || null, simplify: opts.simplify || "picked" });
        } catch (e) { if (i === 7) throw e; }
      }
    },
    async sessionLab(sessionId) {
      const rows = await driver.list("sessions", { id: sessionId }, "lab");
      return rows[0] ? rows[0].lab : null;
    },
    async recentSessions(hours, teacherId) { return driver.recent(new Date(Date.now() - hours * 3600e3).toISOString(), teacherId); },
    async sessionByCode(code) {
      const rows = await driver.list("sessions", { code: (code || "").trim().toUpperCase() });
      return rows[0] || null;
    },
    async snapshot(sessionId) {
      const [s, teams, players] = await Promise.all([
        driver.list("sessions", { id: sessionId }, SESSION_COLS),
        driver.list("teams", { session_id: sessionId }),
        driver.list("players", { session_id: sessionId }),
      ]);
      teams.sort((a, b) => a.idx - b.idx);
      players.sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
      return { session: s[0] || null, teams, players: players.filter((p) => !p.kicked), all: players };
    },
    // Advance a team when every member has cleared the current room.
    // Conditional on the current section, so many clients can call it safely.
    async tryAdvance(team, members, totalRooms) {
      if (!team || team.section >= totalRooms || !members.length) return false;
      if (!members.every((p) => (p.done_section ?? -1) >= team.section)) return false;
      const next = team.section + 1;
      const patch = { section: next, hint: null };
      if (next >= totalRooms) patch.finished_at = nowIso();
      const rows = await driver.update("teams", { id: team.id, section: team.section }, patch);
      return rows.length > 0;
    },
  };

  // Per-device memory (wrapped: storage can throw on locked-down browsers).
  // Per-tab memory: survives a refresh, cleared when the tab is closed.
  Store.tab = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
  };
  Store.local = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };

  window.Store = Store;
})();
