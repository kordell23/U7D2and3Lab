(function () {
  const { h, ROMAN } = UI;
  const app = document.getElementById("app");
  const SAVE = "teamlab_host";
  const MAX_TEAMS = 12;
  const BOT_NAMES = ["Bot Austin", "Bot Bowie", "Bot Crockett", "Bot Seguin", "Bot Travis", "Bot Houston", "Bot Lamar", "Bot Navarro", "Bot Zavala", "Bot Burnet", "Bot Rusk", "Bot Dickinson", "Bot Ruiz", "Bot Hays", "Bot Ross", "Bot Neff"];

  let S = null, lab = null, stopWatch = null, sessionId = null;
  let selected = null, tab = "board", renderQueued = false, dragging = false, lastOk = 0;
  const hintDrafts = {};
  let hostScareSeen = null;

  // ---------- Department ----------
  const COURSES = { "6": "6th World Cultures", "7": "7th Texas History", "8": "8th U.S. History" };
  const TEACHER_KEY = "teamlab_teacher";
  const DEFAULT_TEACHERS = [
    ["Chartier", ["6"]], ["Skeeler", ["6", "7"]], ["Thorne", ["6"]], ["Jumper", ["6"]],
    ["Dorman", ["7"], true], ["Wilkinson", ["7"]],
    ["Burross", ["8"]], ["Picht", ["8"]], ["Wood", ["8"]],
  ];
  let me = null;           // signed-in teacher row
  let course = null;       // course currently shown
  const isAdmin = () => !!(me && me.is_admin);
  const myCourses = () => (me && Array.isArray(me.courses) ? me.courses : []).filter((c) => COURSES[c]);

  async function loadTeachers() {
    let list = [];
    try { list = await Store.list("teachers", {}); } catch (e) { console.error(e); return null; }
    if (!list.length && Store.mode === "demo") {
      for (const [name, courses, admin] of DEFAULT_TEACHERS) await Store.insert("teachers", { name, courses, is_admin: !!admin, pin_hash: null });
      list = await Store.list("teachers", {});
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }

  async function pickTeacherView(err) {
    app.innerHTML = "";
    const list = await loadTeachers();
    if (!list) return app.append(h("main", { class: "stage center" }, h("div", { class: "host-start" },
      h("h1", { class: "display", text: "Almost ready" }),
      h("p", { class: "lede", text: "The teacher list isn't set up yet. Run update-v4.sql in Supabase, then refresh this page." }))));
    const groups = Object.keys(COURSES).map((c) => [c, list.filter((t) => (t.courses || []).includes(c))]);
    app.append(h("main", { class: "stage center" }, h("div", { class: "picker" },
      h("p", { class: "eyebrow", text: "Barwise Live Labs" }),
      h("h1", { class: "display", text: "Who's hosting?" }),
      err ? h("p", { class: "form-err", text: err }) : "",
      groups.map(([c, ts]) => ts.length ? h("section", { class: "pick-group" },
        h("p", { class: "eyebrow", text: COURSES[c] }),
        h("div", { class: "pick-grid" }, ts.map((t) => h("button", { class: "pick-card", type: "button", onclick: () => pinFor(t) },
          h("span", { class: "pick-name", text: t.name }),
          h("span", { class: "muted", text: t.pin_hash ? "Enter PIN" : "Set up your PIN" }))))) : ""))));
  }

  function pinFor(t) {
    app.innerHTML = "";
    const setting = !t.pin_hash;
    const a1 = h("input", { class: "field field-code", type: "password", inputmode: "numeric", maxlength: "4", placeholder: "••••", autocomplete: "off" });
    const a2 = h("input", { class: "field field-code", type: "password", inputmode: "numeric", maxlength: "4", placeholder: "••••", autocomplete: "off" });
    [a1, a2].forEach((x) => x.addEventListener("input", () => { x.value = x.value.replace(/\D/g, ""); }));
    const msg = h("p", { class: "form-err" });
    const form = h("form", { class: "host-start", onsubmit: async (e) => {
      e.preventDefault();
      if (!/^\d{4}$/.test(a1.value)) { msg.textContent = "Use 4 numbers."; return; }
      const hash = await sha(t.id + ":" + a1.value);
      if (setting) {
        if (a1.value !== a2.value) { msg.textContent = "Those don't match. Try again."; a2.value = ""; a2.focus(); return; }
        try { await Store.update("teachers", { id: t.id }, { pin_hash: hash }); } catch (x) { msg.textContent = "Couldn't save. Try again."; return; }
      } else if (hash !== t.pin_hash) { msg.textContent = "Wrong PIN."; a1.value = ""; a1.focus(); return; }
      Store.local.set(TEACHER_KEY, { id: t.id, ok: hash });
      me = Object.assign({}, t, { pin_hash: hash }); course = myCourses()[0] || "7";
      startView();
    } },
      h("p", { class: "eyebrow", text: setting ? "First time? Make a 4-digit PIN" : "Welcome back" }),
      h("h1", { class: "display", text: t.name }),
      h("div", { class: "rule" }),
      h("label", { class: "lbl" }, setting ? "New PIN" : "Your PIN", a1),
      setting ? h("label", { class: "lbl" }, "Type it again", a2) : "",
      msg,
      h("button", { class: "btn btn-gold btn-lg", type: "submit", text: setting ? "Save PIN" : "Continue" }),
      h("button", { class: "btn btn-quiet", type: "button", style: "margin-top:12px;width:100%", text: "Not you? Go back", onclick: () => pickTeacherView() }));
    app.append(h("main", { class: "stage center" }, form));
    a1.focus();
  }

  function signOut() { Store.local.del(TEACHER_KEY); me = null; Store.tab.del(SAVE); if (stopWatch) stopWatch(); stopWatch = null; S = null; sessionId = null; pickTeacherView(); }

  const LAB_PROMPT = (courseName) => `HOW TO DELIVER THIS (most important): Create the lab as a downloadable FILE named "lab.json" that the teacher can download with one click. Do NOT paste the code into the chat. If you truly cannot create files, put ONLY the JSON in a single code block with nothing before or after it, so the teacher can copy it in one piece.

You are building a lab file for "Barwise Live Labs," a team escape-room game for middle school ${courseName} students.
Use the attached slides/notes as the source. Write at a ${courseName.slice(0, 3)} grade reading level. Every answer must be findable in that room's reading. Be historically accurate.

The file must be valid JSON: double quotes, no comments, no trailing commas. The notes after "//" below are just explanations for you; do NOT include them in the file.
Use exactly this shape:
{
  "title": "Short catchy lab title",
  "subtitle": "Unit name · topic",
  "rooms": [            // 5 rooms
    {
      "kicker": "Room I",            // Room I, Room II, Room III, Room IV, Room V
      "title": "Room title",
      "reading": ["Paragraph 1 (2-4 sentences)", "Paragraph 2", "Paragraph 3"],
      "questions": [ ...3 questions, mixed types... ]
    }
  ],
  "exit": [             // exactly 3, in this order: easy recall, medium understanding, hard written analysis
    { "id": "x1", "level": "Approaches", "type": "mc", "prompt": "...", "options": ["right answer", "wrong", "wrong", "wrong"], "answer": 0 },
    { "id": "x2", "level": "Meets", "type": "mc", "prompt": "...", "options": ["...", "...", "...", "..."], "answer": 0 },
    { "id": "x3", "level": "Masters", "type": "response", "prompt": "Explain/analyze... Use evidence from the lab." }
  ]
}

Question types (every question needs a unique "id" like "r1q1" and a short "hint" that points to where the answer is without giving it away):
- Multiple choice: { "id": "r1q1", "type": "mc", "prompt": "...", "options": ["A","B","C","D"], "answer": 0, "hint": "..." }   ("answer" = index of the right option)
- Select all: { "type": "multi", "prompt": "Select ALL that...", "options": [...5-6 options], "answer": [0,2,3], "hint": "..." }
- Short answer: { "type": "text", "prompt": "...", "accept": ["main answer", "other accepted spellings"], "placeholder": "Type your answer", "hint": "..." }
- Put in order: { "type": "order", "prompt": "Put these in order from FIRST (top) to LAST (bottom).", "items": ["first", "second", "third", "fourth"], "hint": "..." }   (items listed in the CORRECT order; dates for each must appear in the reading)
- Matching: { "type": "match", "prompt": "Match each term to what it means.", "pairs": [["term","meaning"], ["term","meaning"], ["term","meaning"], ["term","meaning"]], "hint": "..." }
- Highlight the text: { "type": "highlight", "prompt": "Annotate it: tap the sentence that...", "find": ["exact words copied from ONE sentence of this room's reading"], "tag": "2-3 word label", "hint": "..." }

Rules: Use at least one "highlight" question in most rooms. Mix the other types. Do NOT use any other types. The "find" text must be copied exactly, character for character, from a single sentence in that room's reading. Multiple choice answers should not be guessable from length. Do not include the word "map".

SPANISH (required, for English learners):
- Every question also gets "es": the Spanish version, with the SAME structure and SAME order as English:
  "es": { "prompt": "...", "hint": "...", "options": [...] (same order), "items": [...] (same order), "pairs": [[...],[...]] (same order), "tag": "...", "placeholder": "...", "accept": ["Spanish answers"] } (include only the fields that question has)
- Every room also gets "es": { "title": "...", "reading": [ ["sentence 1", "sentence 2"], ["sentence 1", ...] ] }
  The Spanish reading is a list of paragraphs, and each paragraph is a list of sentences. Each Spanish paragraph must have EXACTLY the same number of sentences as the English paragraph, in the same order, one Spanish sentence per English sentence.
- The lab also gets "es": { "title": "...", "subtitle": "..." }.
Use clear Latin American Spanish at the same reading level.

REMEMBER: deliver it as a downloadable lab.json file, not as code in the chat.`;

  // ---------- Start screen ----------
  async function startView(err) {
    tab = "board";
    document.body.classList.remove("steady");
    if (!me) return pickTeacherView();
    if (!course || (!myCourses().includes(course) && !isAdmin())) course = myCourses()[0] || "7";
    app.innerHTML = "";
    let dbLabs = [];
    try { dbLabs = await Store.list("labs", {}); } catch (e) { console.error(e); }
    dbLabs.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const builtins = Object.values(window.LABS || {});
    const all = builtins.map((l) => ({ key: "file:" + l.id, title: l.title, course: l.course || "7", unit: l.unit || "Other", rooms: l.rooms.length, data: l, builtin: true }))
      .concat(dbLabs.map((l) => ({ key: "db:" + l.id, id: l.id, title: l.title, course: l.course || (l.data && l.data.course) || "7", unit: l.unit || (l.data && l.data.unit) || "Other", rooms: ((l.data || {}).rooms || []).length, data: l.data, added_by: l.added_by })));
    const mine = all.filter((l) => l.course === course);
    const units = [...new Set(mine.map((l) => l.unit))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    let recent = [];
    try { recent = await Store.recentSessions(24 * 60, me.id); } catch (e) { console.error(e); }
    const labTitle = (labId) => (all.find((l) => l.key === labId) || {}).title || (window.LABS[labId] || {}).title || "Lab";
    const when = (iso) => new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    const histList = h("ul", { class: "lib-list hist-list", hidden: true }, recent.map((r) => h("li", {},
      h("span", {}, h("b", { class: "recent-code", text: r.code }), " " + labTitle(r.lab_id)),
      h("span", { class: "row" },
        h("span", { class: "muted", text: `${when(r.created_at)} · ${r.mode === "solo" ? "Solo" : "Teams"}${r.status === "ended" ? "" : " · still open"}` }),
        h("button", { class: "btn btn-ghost sm", type: "button", text: r.status === "ended" ? "Results" : "Reopen", onclick: () => { tab = r.status === "ended" ? "results" : "board"; open(r.id, true); } })))));
    const recentBox = h("div", { class: "lib hist" },
      h("div", { class: "lib-head" }, h("p", { class: "eyebrow", text: "My game history" }),
        recent.length ? h("button", { class: "btn btn-ghost sm", type: "button", text: `Show past games (${recent.length})`, onclick: (e) => { histList.hidden = !histList.hidden; e.target.textContent = histList.hidden ? `Show past games (${recent.length})` : "Hide"; } }) : h("span", { class: "muted", text: "No games yet" })),
      histList);

    const pick = h("select", { class: "field" }, mine.length ? units.map((u) => h("optgroup", { label: u }, mine.filter((l) => l.unit === u).map((l) => h("option", { value: l.key, text: l.title })))) : h("option", { value: "", text: "No labs yet for this course" }));
    let mode = "teams";
    const teamCount = h("select", { class: "field" }, Array.from({ length: MAX_TEAMS - 1 }, (_, i) => i + 2).map((n) => h("option", { value: n, text: n + " teams", selected: n === 6 })));
    const teamRow = h("label", { class: "lbl" }, "Number of teams", teamCount);
    const pu = h("input", { type: "checkbox", checked: true });
    const sc = h("input", { type: "checkbox" });
    const seg = h("div", { class: "seg-ctl" });
    const drawSeg = () => {
      seg.innerHTML = "";
      [["teams", "Teams"], ["solo", "Solo race"]].forEach(([k, label]) => seg.append(h("button", { type: "button", class: mode === k ? "on" : "", text: label, onclick: () => { mode = k; teamRow.hidden = k === "solo"; drawSeg(); } })));
    };
    drawSeg();
    const code = h("input", { class: "field field-code", maxlength: "5", placeholder: "CODE" });
    code.addEventListener("input", () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); });
    const msg = h("p", { class: "form-err", text: err || "" });

    const hostBtn = h("button", { class: "btn btn-gold btn-lg", text: "Host new game", disabled: !mine.length, onclick: async () => {
      hostBtn.disabled = true;
      try {
        const chosen = all.find((l) => l.key === pick.value);
        const n = mode === "solo" ? 0 : +teamCount.value;
        const s = await Store.createSession({ labId: pick.value, lab: chosen.data, mode, teamCount: n, powerups: pu.checked, scare: sc.checked, teacherId: me.id });
        for (let i = 0; i < n; i++) await Store.insert("teams", { session_id: s.id, name: "Team " + (i + 1), idx: i, section: 0 });
        open(s.id);
      } catch (x) { console.error(x); msg.textContent = "Couldn't create a game. Make sure the latest update SQL was run in Supabase."; hostBtn.disabled = false; }
    } });

    // Lab library (this course only)
    const fileIn = h("input", { type: "file", accept: ".json,application/json", hidden: true });
    const libMsg = h("p", { class: "lib-msg" });
    const uploadBox = h("div", { class: "upload-box", hidden: true });
    // Accepts a file OR code pasted from an AI chat (strips ```json fences and any chatter around the JSON)
    function parseLab(text) {
      let t = String(text || "").trim().replace(/^\uFEFF/, "");
      const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
      if (fence) t = fence[1].trim();
      const a = t.indexOf("{"), b = t.lastIndexOf("}");
      if (a > 0 || (b >= 0 && b < t.length - 1)) t = t.slice(a, b + 1);
      try { return JSON.parse(t); } catch (e) {
        // Only if it doesn't read cleanly: drop "//" comment lines and trailing commas, then try again
        return JSON.parse(t.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"));
      }
    }
    const pasteArea = h("textarea", { class: "field field-area paste-area", placeholder: "Paste everything the AI wrote here (it's okay if there's extra text around the code)" });
    const pasteBox = h("div", { class: "upload-box", hidden: true }, pasteArea,
      h("div", { class: "row", style: "margin-top:8px" },
        h("button", { class: "btn btn-gold sm", type: "button", text: "Check lab", onclick: () => handleLab(pasteArea.value) }),
        h("button", { class: "btn btn-quiet sm", type: "button", text: "Cancel", onclick: () => { pasteBox.hidden = true; pasteArea.value = ""; } })));
    fileIn.addEventListener("change", async () => {
      const f = fileIn.files[0]; fileIn.value = ""; if (!f) return;
      handleLab(await f.text());
    });
    async function handleLab(text) {
      libMsg.className = "lib-msg"; libMsg.textContent = "Checking\u2026"; uploadBox.hidden = true;
      let data;
      try { data = parseLab(text); } catch (e) { libMsg.className = "lib-msg bad"; libMsg.textContent = "Couldn't read that as a lab. Make sure you copied ALL of what the AI wrote, from the first { to the last }. If it got cut off, tell the AI \u201cfinish the file\u201d and copy it again."; return; }
      pasteBox.hidden = true; pasteArea.value = "";
      const problems = Game.validateLab(data);
      if (problems.length) { libMsg.className = "lib-msg bad"; libMsg.textContent = "Problems: " + problems.slice(0, 4).join(" "); return; }
      libMsg.textContent = `“${data.title}” looks good. Which unit is it for?`;
      const unitIn = h("input", { class: "field sm", list: "unitlist", placeholder: "e.g. Unit 7 · Early Statehood", value: data.unit || "" });
      uploadBox.innerHTML = "";
      uploadBox.append(h("datalist", { id: "unitlist" }, units.map((u) => h("option", { value: u }))),
        h("div", { class: "row" }, unitIn, h("button", { class: "btn btn-gold sm", type: "button", text: "Save to " + COURSES[course], onclick: async () => {
          const unit = unitIn.value.trim() || "Other";
          try { await Store.insert("labs", { title: data.title, data, course, unit, added_by: me.id }); startView(); }
          catch (e) { console.error(e); libMsg.className = "lib-msg bad"; libMsg.textContent = "Couldn't save the lab. Make sure update-v4.sql was run."; }
        } })));
      uploadBox.hidden = false; unitIn.focus();
    }
    const promptNote = h("p", { class: "lib-msg", hidden: true });
    const lib = h("div", { class: "lib" },
      h("div", { class: "lib-head" }, h("p", { class: "eyebrow", text: `${COURSES[course]} labs` }),
        h("div", { class: "row" },
          h("button", { class: "btn btn-quiet sm", type: "button", text: "Copy AI lab prompt", onclick: async () => {
            const text = LAB_PROMPT(COURSES[course]);
            try { await navigator.clipboard.writeText(text); promptNote.textContent = "Copied. Paste it into Claude (or another AI) with your slides attached. If it gives you a file, use + Add lab file. If it writes code in the chat instead, copy all of it and use Paste lab code."; }
            catch (e) { promptNote.textContent = "Couldn't copy automatically. Select the text below and copy it."; promptNote.append(h("textarea", { class: "field field-area", readonly: true, text: text })); }
            promptNote.hidden = false;
          } }),
          h("button", { class: "btn btn-ghost sm", type: "button", text: "Paste lab code", onclick: () => { pasteBox.hidden = false; pasteArea.focus(); } }),
          h("button", { class: "btn btn-ghost sm", type: "button", text: "+ Add lab file", onclick: () => fileIn.click() }))),
      fileIn, pasteBox, libMsg, uploadBox, promptNote,
      units.map((u) => h("div", { class: "unit-block" },
        h("p", { class: "unit-name", text: u }),
        h("ul", { class: "lib-list" }, mine.filter((l) => l.unit === u).map((l) => h("li", {}, h("span", { text: l.title }), h("span", { class: "row" },
          h("span", { class: "muted", text: `${l.rooms} rooms${l.builtin ? " · built in" : ""}` }),
          !l.builtin && (isAdmin() || l.added_by === me.id) ? h("button", { class: "btn btn-quiet sm", type: "button", text: "Delete", onclick: async () => { if (confirm(`Delete "${l.title}" for everyone in ${COURSES[course]}?`)) { await Store.remove("labs", { id: l.id }); startView(); } } }) : "")))))),
      !mine.length ? h("p", { class: "muted", text: "No labs yet. Add one with + Add lab file." }) : "");

    const courseTabs = myCourses().length > 1 || isAdmin() ? h("div", { class: "seg-ctl course-tabs" },
      (isAdmin() ? Object.keys(COURSES) : myCourses()).map((c) => h("button", { type: "button", class: c === course ? "on" : "", text: COURSES[c], onclick: () => { course = c; startView(); } }))) : "";

    // Desktop layout: top bar with teacher + grade tabs, then setup (left) and library/history (right)
    const toggles = h("div", { class: "opt-row" },
      h("label", { class: "check" }, pu, h("span", { text: "Power-ups on" })),
      h("label", { class: "check" }, sc, h("span", { text: "Surprise mode" })));
    const setupRow = h("div", { class: "setup-row" }, h("div", { class: "lbl" }, "Game type", seg), teamRow);
    app.append(h("main", { class: "stage dash" },
      h("header", { class: "dash-head" },
        h("div", {},
          h("p", { class: "eyebrow", text: `${me.name} \u00b7 ${myCourses().map((c) => COURSES[c]).join(" & ")}` }),
          h("h1", { class: "display", text: "Start a game" })),
        h("div", { class: "dash-head-r" },
          courseTabs,
          h("div", { class: "row" },
            isAdmin() ? h("button", { class: "btn btn-quiet sm", type: "button", text: "Admin", onclick: adminView }) : "",
            h("button", { class: "btn btn-quiet sm", type: "button", text: "Switch teacher", onclick: signOut })))),
      h("div", { class: "dash-grid" },
        h("section", { class: "panel setup" },
          h("p", { class: "eyebrow", text: "New game" }),
          h("label", { class: "lbl" }, "Lab", pick),
          setupRow,
          toggles,
          hostBtn, msg,
          h("div", { class: "or" }, h("span", { text: "or reopen a game" })),
          h("div", { class: "row" }, code, h("button", { class: "btn btn-ghost", text: "Open", onclick: async () => {
            const s = await Store.sessionByCode(code.value); if (!s) { msg.textContent = "No game with that code."; return; } open(s.id);
          } }))),
        h("section", { class: "panel library" }, lib, recentBox))));
  }

  // ---------- Admin (Dorman) ----------
  async function adminView() {
    if (!isAdmin()) return startView();
    app.innerHTML = "";
    const teachers = (await loadTeachers()) || [];
    let labs = []; try { labs = await Store.list("labs", {}); } catch (e) {}
    let games = []; try { games = await Store.recentSessions(24 * 60); } catch (e) {}
    const tName = (id) => (teachers.find((t) => t.id === id) || {}).name || "—";
    const courseBoxes = (sel) => Object.keys(COURSES).map((c) => { const cb = h("input", { type: "checkbox", value: c, checked: sel.includes(c) }); return h("label", { class: "check inline" }, cb, h("span", { text: c + "th" })); });

    const addName = h("input", { class: "field sm", placeholder: "Last name" });
    const addCourses = h("span", { class: "row" }, courseBoxes([]));
    const tList = h("ul", { class: "lib-list" }, teachers.map((t) => {
      const boxes = h("span", { class: "row" }, courseBoxes(t.courses || []));
      return h("li", {},
        h("span", {}, h("b", { text: t.name }), t.is_admin ? h("span", { class: "muted", text: " · admin" }) : ""),
        h("span", { class: "row" }, boxes,
          h("button", { class: "btn btn-quiet sm", type: "button", text: "Save", onclick: async () => {
            const cs = [...boxes.querySelectorAll("input:checked")].map((x) => x.value);
            await Store.update("teachers", { id: t.id }, { courses: cs }); adminView();
          } }),
          h("button", { class: "btn btn-quiet sm", type: "button", text: "Reset PIN", disabled: !t.pin_hash, onclick: async () => { if (confirm(`Reset ${t.name}'s PIN? They'll make a new one next time.`)) { await Store.update("teachers", { id: t.id }, { pin_hash: null }); adminView(); } } }),
          t.id !== me.id ? h("button", { class: "btn btn-quiet sm", type: "button", text: "Remove", onclick: async () => { if (confirm(`Remove ${t.name}?`)) { await Store.remove("teachers", { id: t.id }); adminView(); } } }) : ""));
    }));

    const labRows = h("ul", { class: "lib-list" }, labs.map((l) => {
      const cSel = h("select", { class: "field sm" }, Object.keys(COURSES).map((c) => h("option", { value: c, text: COURSES[c], selected: (l.course || "7") === c })));
      const uIn = h("input", { class: "field sm", value: l.unit || "", placeholder: "Unit" });
      return h("li", {}, h("span", { text: l.title }), h("span", { class: "row" }, cSel, uIn,
        h("button", { class: "btn btn-quiet sm", type: "button", text: "Save", onclick: async () => { await Store.update("labs", { id: l.id }, { course: cSel.value, unit: uIn.value.trim() || "Other" }); adminView(); } }),
        h("button", { class: "btn btn-quiet sm", type: "button", text: "Delete", onclick: async () => { if (confirm(`Delete "${l.title}"?`)) { await Store.remove("labs", { id: l.id }); adminView(); } } })));
    }));

    const when = (iso) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    const gameRows = h("ul", { class: "lib-list" }, games.map((g) => h("li", {},
      h("span", {}, h("b", { class: "recent-code", text: g.code }), ` ${tName(g.teacher_id)}`),
      h("span", { class: "row" }, h("span", { class: "muted", text: `${when(g.created_at)} · ${g.status}` }),
        h("button", { class: "btn btn-ghost sm", type: "button", text: "Open", onclick: () => { tab = g.status === "ended" ? "results" : "board"; open(g.id, true); } })))));

    app.append(h("main", { class: "stage" }, h("div", { class: "admin" },
      h("div", { class: "who" }, h("p", { class: "eyebrow", text: "Admin" }), h("button", { class: "btn btn-ghost sm", type: "button", text: "← Back", onclick: () => startView() })),
      h("h1", { class: "display", text: "Department settings" }),
      h("section", { class: "lib" }, h("p", { class: "eyebrow", text: "Teachers" }), tList,
        h("div", { class: "row add-row" }, addName, addCourses, h("button", { class: "btn btn-gold sm", type: "button", text: "+ Add teacher", onclick: async () => {
          const name = addName.value.trim(); const cs = [...addCourses.querySelectorAll("input:checked")].map((x) => x.value);
          if (!name || !cs.length) return alert("Type a name and check at least one grade.");
          await Store.insert("teachers", { name, courses: cs, is_admin: false, pin_hash: null }); adminView();
        } }))),
      h("section", { class: "lib" }, h("p", { class: "eyebrow", text: "Uploaded labs" }), labs.length ? labRows : h("p", { class: "muted", text: "None yet." })),
      h("section", { class: "lib" }, h("p", { class: "eyebrow", text: "All games (last 60 days)" }), games.length ? gameRows : h("p", { class: "muted", text: "None yet." })))));
  }

  // ---------- Live ----------
  async function open(id, keepTab) {
    if (!keepTab) tab = "board";
    sessionId = id; Store.tab.set(SAVE, { sessionId: id }); hostScareSeen = null;
    if (stopWatch) stopWatch();
    lab = null;
    try { lab = await Store.sessionLab(id); } catch (e) {}
    const refresh = async () => {
      try {
        const snap = await Store.snapshot(id);
        if (sessionId !== id) return; // this game was closed while we were loading
        S = snap;
        lastOk = Date.now();
        const at = S.session && S.session.scare_at;
        if (hostScareSeen === null) hostScareSeen = at || "";
        else if (at && at !== hostScareSeen) { hostScareSeen = at; if (Date.now() - new Date(at).getTime() < 15000 && window.Scare) Scare.play(); }
        if (!S.session) { Store.tab.del(SAVE); return startView("That game no longer exists."); }
        if (!lab) lab = window.LABS[S.session.lab_id.replace(/^file:/, "")];
        if (!lab) return startView("Couldn't load that game's lab.");
        if (S.session.status === "running") {
          for (const t of S.teams) {
            const m = S.players.filter((p) => p.team_id === t.id);
            if (await Store.tryAdvance(t, m, lab.rooms.length)) return;
          }
        }
        queueRender();
      } catch (e) { console.error(e); }
    };
    stopWatch = Store.watch(id, refresh, { alwaysPoll: true });
    refresh();
  }
  // Redraw only when something changed, and never while a click/drag is in progress.
  let pointerDown = false, pointerAt = 0, lastSig = "", forceNext = false, typedAt = 0;
  const release = () => { setTimeout(() => { pointerDown = false; if (pendingRender) queueRender(true); }, 120); };
  document.addEventListener("pointerdown", () => { pointerDown = true; pointerAt = Date.now(); }, true);
  document.addEventListener("pointerup", release, true);
  document.addEventListener("pointercancel", release, true);
  window.addEventListener("blur", release);
  document.addEventListener("input", () => { typedAt = Date.now(); }, true);
  // Keep redrawing every couple seconds no matter what, so the board can never get stuck.
  setInterval(() => { if (S && lab) queueRender(); }, 2000);
  let pendingRender = false;
  function queueRender(force) {
    if (force) forceNext = true;
    if (renderQueued) return; renderQueued = true;
    setTimeout(() => { renderQueued = false; render(); }, 0);
  }
  const solo = () => S.session.mode === "solo";

  // ---------- Actions ----------
  const setStatus = (status) => Store.update("sessions", { id: sessionId }, { status });
  async function addTeam() {
    if (S.teams.length >= MAX_TEAMS) return alertLine(`Max is ${MAX_TEAMS} teams.`);
    const idx = S.teams.length ? Math.max(...S.teams.map((t) => t.idx)) + 1 : 0;
    await Store.insert("teams", { session_id: sessionId, name: "Team " + (idx + 1), idx, section: 0 });
  }
  async function movePlayer(pid, teamId) {
    selected = null;
    const p = S.players.find((x) => x.id === pid); if (!p || p.team_id === teamId) return queueRender(true);
    await Store.update("players", { id: pid }, { team_id: teamId });
  }
  async function placeLeftovers() {
    const pool = S.players.filter((p) => !p.team_id);
    if (!pool.length || !S.teams.length) return;
    const counts = new Map(S.teams.map((t) => [t.id, S.players.filter((p) => p.team_id === t.id).length]));
    for (const p of pool) {
      const t = S.teams.slice().sort((a, b) => counts.get(a.id) - counts.get(b.id))[0];
      counts.set(t.id, counts.get(t.id) + 1);
      await Store.update("players", { id: p.id }, { team_id: t.id });
    }
  }
  async function deleteTeam(t) {
    for (const p of S.players.filter((p) => p.team_id === t.id)) await Store.update("players", { id: p.id }, { team_id: null });
    await Store.remove("teams", { id: t.id });
  }
  async function kick(p) {
    if (!p.is_bot && !confirm(`Remove ${p.name} from the game?`)) return;
    await Store.update("players", { id: p.id }, { kicked: true, team_id: null });
  }
  async function forceUnlock(t) {
    const next = t.section + 1; const patch = { section: next, hint: null };
    if (next >= lab.rooms.length) patch.finished_at = Store.nowIso();
    await Store.update("teams", { id: t.id, section: t.section }, patch);
  }
  async function sendHint(t, text) { await Store.update("teams", { id: t.id }, { hint: text || null }); }

  // ---------- Jump scare ----------
  async function scareNow() { await Store.update("sessions", { id: sessionId }, { scare_at: new Date().toISOString(), scare_plan: null }); }
  setInterval(() => {
    if (!S || S.session.status !== "running" || !S.session.scare_plan) return;
    if (Date.now() >= new Date(S.session.scare_plan).getTime()) { S.session.scare_plan = null; scareNow(); }
  }, 1000);

  // ---------- Test bots ----------
  const botMem = {};      // bot id -> latest row the bot wrote (bots own their rows)
  const botNext = {};     // bot id -> next action time
  const rand = (a, b) => a + Math.random() * (b - a);
  async function addBots(n) {
    const used = new Set(S.all.map((p) => p.name));
    const names = BOT_NAMES.filter((x) => !used.has(x));
    const counts = new Map(S.teams.map((t) => [t.id, S.players.filter((p) => p.team_id === t.id).length]));
    for (let i = 0; i < n; i++) {
      const name = names[i] || "Bot " + Math.floor(rand(100, 999));
      let teamId = null;
      if (solo()) {
        const t = await Store.insert("teams", { session_id: sessionId, name, idx: S.teams.length + i, section: 0 });
        teamId = t.id;
      } else if (S.teams.length) {
        const sorted = S.teams.slice().sort((a, b) => counts.get(a.id) - counts.get(b.id) || Math.random() - 0.5);
        teamId = sorted[0].id;
        counts.set(teamId, counts.get(teamId) + 1);
      }
      await Store.insert("players", { session_id: sessionId, name, team_id: teamId, is_bot: true, done_section: -1, answers: {}, qstate: {}, score: 0, streak: 0, powerups: [], exit_done: false, kicked: false });
    }
  }
  async function removeBots() {
    for (const p of S.players.filter((p) => p.is_bot)) {
      await Store.update("players", { id: p.id }, { kicked: true, team_id: null });
      if (solo() && p.team_id) await Store.remove("teams", { id: p.team_id });
    }
  }
  async function botWrite(bot, patch) {
    Object.assign(bot, patch);
    botMem[bot.id] = Object.assign({}, bot);
    await Store.update("players", { id: bot.id }, patch);
  }
  async function botAct(row) {
    const bot = Object.assign({}, row, botMem[row.id] || {}, { team_id: row.team_id, kicked: row.kicked });
    const team = S.teams.find((t) => t.id === bot.team_id);
    if (!team) return;
    const N = lab.rooms.length;
    const rp = Game.rewindPatch(bot, team, lab);
    if (rp) return botWrite(bot, rp);
    if (team.section >= N) {
      if (bot.exit_done) return;
      const vals = {};
      (lab.exit || []).forEach((q) => {
        if (q.type === "mc") { const ok = Math.random() < 0.75; const i = ok ? q.answer : (q.answer + 1) % q.options.length; vals[q.id] = { choice: q.options[i], correct: ok }; }
        else vals[q.id] = { text: "(test bot answer)" };
      });
      return botWrite(bot, { exit: vals, exit_done: true });
    }
    const sec = team.section;
    if ((bot.done_section ?? -1) >= sec || Game.frozen(team)) return;
    const qs = lab.rooms[sec].questions;
    const q = qs.find((x) => !Game.has(bot.answers, x.id)); if (!q) return;
    // maybe use a power-up
    if (S.session.powerups && (bot.powerups || []).length && Math.random() < 0.4) {
      const type = bot.powerups[0];
      const targets = S.teams.filter((t) => t.id !== team.id && t.section < N && S.players.some((p) => p.team_id === t.id));
      if (type === "skip") { await Game.usePower(Store, bot, team, "skip"); const r = Game.correctPatch(bot, lab, sec, q.id, { skip: true }); return botWrite(bot, r.patch); }
      if (!Game.POWERS[type].target || targets.length) {
        await Game.usePower(Store, bot, team, type, targets[Math.floor(Math.random() * targets.length)]);
        botMem[bot.id] = Object.assign({}, bot);
        return;
      }
    }
    const st = (bot.qstate || {})[q.id] || {};
    if (!st.m && Math.random() < 0.25) return botWrite(bot, Game.missPatch(bot, q.id));
    if (st.m && !st.h && q.hint && Math.random() < 0.3) { const hp = Game.hintPatch(bot, q.id); if (hp) return botWrite(bot, hp); }
    const r = Game.correctPatch(bot, lab, sec, q.id, { powerupsOn: S.session.powerups });
    return botWrite(bot, r.patch);
  }
  setInterval(() => {
    if (!S || !lab || S.session.status !== "running") return;
    const now = Date.now();
    S.players.filter((p) => p.is_bot && p.id).forEach((p) => {
      if (!botNext[p.id]) botNext[p.id] = now + rand(1500, 5000);
      if (now < botNext[p.id]) return;
      botNext[p.id] = now + rand(3000, 7500);
      botAct(p).catch((e) => console.error("bot", e));
    });
  }, 500);

  // ---------- Render ----------
  function render() {
    // Remember a hint box that's being typed in, then put the cursor right back after redrawing.
    const ae = document.activeElement;
    const keep = ae && ae.dataset && ae.dataset.keep ? { id: ae.dataset.keep, start: ae.selectionStart, end: ae.selectionEnd } : null;
    try { renderBoard(); } catch (e) { console.error("render", e); }
    if (keep) {
      const el = document.querySelector(`input[data-keep="${keep.id}"]`);
      if (el && document.activeElement !== el) { el.focus(); try { el.setSelectionRange(keep.start, keep.end); } catch (e) {} }
    }
    updateFreshness();
  }
  function updateFreshness() {
    const el = document.getElementById("fresh"); if (!el || !lastOk) return;
    const sec = Math.round((Date.now() - lastOk) / 1000);
    el.className = "fresh" + (sec > 12 ? " stale" : "");
    el.textContent = sec > 12 ? `Reconnecting\u2026 last update ${sec}s ago` : `Updated ${sec < 2 ? "just now" : sec + "s ago"}`;
  }
  setInterval(updateFreshness, 1000);
  function renderBoard() {
    if (!S || !lab) return;
    const s = S.session;
    const ae = document.activeElement;
    const holding = (pointerDown && Date.now() - pointerAt < 1500) || (dragging && Date.now() - pointerAt < 10000);           // mid-click or mid-drag
    if (holding) { pendingRender = true; return; }
    const sig = JSON.stringify([S.session, S.teams, S.all, tab, selected, Math.floor(Date.now() / 5000)]);
    if (sig === lastSig && !forceNext) return;
    lastSig = sig; forceNext = false; pendingRender = false;
    // After the first draw of the board, stop replaying entrance animations (that's what looked like flicker).
    if (!document.body.classList.contains("steady")) setTimeout(() => document.body.classList.add("steady"), 900);
    app.innerHTML = "";
    const joinUrl = location.origin + location.pathname.replace(/host(\.html)?$/, "");
    const statusLabel = { lobby: "Lobby", running: "Live", paused: "Paused", ended: "Ended" }[s.status];
    const bots = S.players.filter((p) => p.is_bot).length;

    const controls = h("div", { class: "controls" });
    if (s.status === "lobby") controls.append(h("button", { class: "btn btn-gold", text: "Start lab", onclick: () => {
      if (!S.players.length) return alertLine("No one has joined yet. Add test bots to try it alone.");
      const loose = S.players.filter((p) => !p.team_id).length;
      if (loose && !solo() && !confirm(`${loose} student${loose > 1 ? "s are" : " is"} not on a team yet. Start anyway?`)) return;
      const patch = { status: "running" };
      if (s.scare && !s.scare_plan) patch.scare_plan = new Date(Date.now() + (3 + Math.random() * 7) * 60000).toISOString();
      Store.update("sessions", { id: sessionId }, patch);
    } }));
    if (s.status === "running") controls.append(h("button", { class: "btn btn-ghost", text: "Pause all", onclick: () => setStatus("paused") }));
    if (s.status === "running") controls.append(h("button", { class: "plain-btn", type: "button", text: "button", onclick: (e) => { e.currentTarget.blur(); scareNow(); } }));
    if (s.status === "paused") controls.append(h("button", { class: "btn btn-gold", text: "Resume", onclick: () => setStatus("running") }));
    if (s.status !== "ended") controls.append(h("button", { class: "btn btn-quiet", text: "End game", onclick: () => { if (confirm("End the game for everyone?")) { setStatus("ended"); tab = "results"; queueRender(true); } } }));
    controls.append(h("button", { class: "btn btn-quiet", text: tab === "board" ? "Results" : "Board", onclick: () => { tab = tab === "board" ? "results" : "board"; queueRender(true); } }));
    controls.append(h("button", { class: "btn btn-quiet", text: "New game", onclick: async () => {
      if (s.status !== "ended") { if (!confirm("End this game for everyone and start a new one?")) return; await setStatus("ended"); }
      Store.tab.del(SAVE); if (stopWatch) stopWatch(); stopWatch = null; S = null; sessionId = null; startView(); } }));

    app.append(h("header", { class: "hostbar" },
      h("div", { class: "brand" }, h("span", { class: "brand-mark", text: "TL" }), h("div", {}, h("span", { class: "brand-name", text: lab.title }), h("span", { class: "brand-sub", text: (solo() ? "Solo race" : "Teams") + (s.powerups ? " · Power-ups on" : "") }))),
      h("div", { class: "status-wrap" }, h("div", { class: "status s-" + s.status }, h("span", { class: "status-dot" }), statusLabel), h("span", { id: "fresh", class: "fresh" })),
      controls));
    if (Store.mode === "demo") app.append(h("div", { class: "demo-flag inline", text: "Demo mode · only works in this browser." }));
    app.append(h("div", { class: "host-alert", id: "hostAlert", text: Date.now() < alertMsg.until ? alertMsg.text : "" }));

    if (tab === "results") return app.append(resultsView());

    if (s.status !== "ended") {
      app.append(h("section", { class: "join-hero" + (s.status === "lobby" ? "" : " compact") },
        h("div", {}, h("p", { class: "eyebrow", text: "Join at" }), h("p", { class: "join-url", text: joinUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") })),
        h("div", { class: "code-block" }, h("p", { class: "eyebrow", text: "Game code" }), h("p", { class: "big-code", text: s.code })),
        h("div", { class: "count" }, h("p", { class: "eyebrow", text: "Players" }), h("p", { class: "big-num", text: String(S.players.length) }))));
    }

    // tools row: bots + test link + feed
    const feed = S.teams.filter((t) => t.last_attack).map((t) => ({ t, a: t.last_attack })).sort((x, y) => (x.a.at < y.a.at ? 1 : -1)).slice(0, 3);
    app.append(h("section", { class: "toolsrow" },
      h("div", { class: "row" },
        h("span", { class: "eyebrow", text: "Test" }),
        h("button", { class: "btn btn-ghost sm", text: "+ 3 bots", onclick: () => addBots(3) }),
        h("button", { class: "btn btn-ghost sm", text: "+ 8 bots", onclick: () => addBots(8) }),
        bots ? h("button", { class: "btn btn-quiet sm", text: `Remove ${bots} bot${bots > 1 ? "s" : ""}`, onclick: removeBots }) : "",
        h("a", { class: "btn btn-quiet sm", href: "index.html?code=" + s.code, target: "_blank", rel: "noopener", text: "Open a student view ↗" })),
      feed.length ? h("ul", { class: "feed" }, feed.map(({ t, a }) => h("li", { text:
        a.type === "blocked" ? `${t.name}'s shield blocked ${a.by}` : `${a.by} ${a.type === "freeze" ? "froze" : "rewound"} ${t.name}` }))) : ""));

    if (solo()) return app.append(soloBoard());

    const pool = S.players.filter((p) => !p.team_id);
    app.append(dropZone(null, h("section", { class: "pool" },
      h("div", { class: "pool-head" },
        h("p", { class: "eyebrow", text: `Not on a team · ${pool.length}` }),
        h("div", { class: "row" },
          pool.length ? h("button", { class: "btn btn-ghost sm", text: "Place them on teams", onclick: placeLeftovers }) : "",
          S.teams.length < MAX_TEAMS ? h("button", { class: "btn btn-ghost sm", text: "+ Team", onclick: addTeam }) : "")),
      h("div", { class: "chips" }, pool.length ? pool.map((p) => chip(p, null)) : h("p", { class: "muted", text: "Students pick their team when they join. Drag anyone to move them." })))));

    const ranked = Game.rankTeams(S.teams, S.players);
    const scoreOf = new Map(ranked.map((x, i) => [x.team.id, { score: x.score, rank: i + 1 }]));
    const grid = h("section", { class: "teams" });
    S.teams.forEach((t) => grid.append(teamCard(t, scoreOf.get(t.id))));
    app.append(grid);
  }

  let alertMsg = { text: "", until: 0 };
  function alertLine(text) {
    alertMsg = { text, until: Date.now() + 4000 };
    const a = document.getElementById("hostAlert"); if (a) a.textContent = text;
    setTimeout(() => { if (Date.now() >= alertMsg.until) { const el = document.getElementById("hostAlert"); if (el) el.textContent = ""; } }, 4100);
  }

  function dropZone(teamId, el) {
    el.addEventListener("dragover", (e) => { e.preventDefault(); el.classList.add("over"); });
    el.addEventListener("dragleave", () => el.classList.remove("over"));
    el.addEventListener("drop", (e) => { e.preventDefault(); el.classList.remove("over"); const pid = e.dataTransfer.getData("text/plain"); if (pid) movePlayer(pid, teamId); });
    el.addEventListener("click", (e) => { if (selected && !e.target.closest(".chip, button, input, select, a")) movePlayer(selected, teamId); });
    if (selected) el.classList.add("droppable");
    return el;
  }

  // Per-student Simplify switch (only when the game is set to "only students I turn on")
  function simpToggle(p) {
    return ""; // Simplify removed
    return h("button", { class: "chip-s" + (p.supports ? " on" : ""), type: "button", title: p.supports ? "Simplify is ON for " + p.name : "Turn on Simplify for " + p.name,
      text: "\u2702", onclick: (e) => { e.stopPropagation(); Store.update("players", { id: p.id }, { supports: !p.supports }); } });
  }
  function chip(p, team) {
    const N = lab.rooms.length;
    const sec = team ? team.section : -1;
    const live = S.session.status !== "lobby";
    const clear = team && live && sec < N && (p.done_section ?? -1) >= sec;
    const out = team && sec >= N;
    const el = h("div", { class: "chip" + (selected === p.id ? " sel" : "") + (clear || (out && p.exit_done) ? " clear" : "") + (p.is_bot ? " bot" : ""), draggable: "true", title: "Drag to a team, or click then click a team" },
      h("span", { class: "chip-dot" }),
      h("span", { class: "chip-name", text: p.name }),
      live ? h("span", { class: "chip-pts", text: String(p.score || 0) }) : "",
      out ? h("span", { class: "chip-tag", text: p.exit_done ? "Ticket in" : "Exit ticket" }) : "",
      simpToggle(p),
      h("button", { class: "chip-x", type: "button", "aria-label": "Remove " + p.name, text: "×", onclick: (e) => { e.stopPropagation(); kick(p); } }));
    el.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", p.id); el.classList.add("dragging"); dragging = true; });
    el.addEventListener("dragend", () => { dragging = false; queueRender(true); });
    el.addEventListener("click", (e) => { e.stopPropagation(); selected = selected === p.id ? null : p.id; queueRender(true); });
    return el;
  }

  function track(t, members) {
    const N = lab.rooms.length; const done = t.section >= N;
    const cleared = members.filter((p) => (p.done_section ?? -1) >= t.section).length;
    // finer progress: count answered questions in the current room
    let frac = 0;
    if (!done && members.length) {
      const qs = lab.rooms[t.section].questions;
      frac = members.reduce((a, p) => a + qs.filter((q) => Game.has(p.answers, q.id)).length / qs.length, 0) / members.length;
    }
    return { done, cleared, frac, el: h("div", { class: "track" }, Array.from({ length: N }, (_, i) => h("span", { class: "seg" + (i < t.section || done ? " full" : i === t.section ? " part" : ""), style: i === t.section && !done ? `--p:${frac}` : null }))) };
  }

  function teamCard(t, sc) {
    const members = S.players.filter((p) => p.team_id === t.id);
    const s = S.session.status;
    const tr = track(t, members);
    const waiting = tr.done ? [] : members.filter((p) => (p.done_section ?? -1) < t.section);
    const hintInput = h("input", { class: "field sm", placeholder: "Type a hint for this team", "data-keep": t.id, value: hintDrafts[t.id] || "" });
    hintInput.addEventListener("input", () => { hintDrafts[t.id] = hintInput.value; });
    const hintRow = s === "running" && !tr.done && members.length ? h("div", { class: "hint-row" }, hintInput,
      h("button", { class: "btn btn-ghost sm", text: "Send", onclick: () => { const v = hintInput.value.trim(); if (v) { delete hintDrafts[t.id]; hintInput.value = ""; hintInput.blur(); sendHint(t, v); } } }),
      t.hint ? h("button", { class: "btn btn-quiet sm", text: "Clear", onclick: () => sendHint(t, null) }) : "") : "";
    hintInput.addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.nextSibling.click(); });
    const status = [];
    if (Game.frozen(t)) status.push(h("span", { class: "tag tag-ice", text: "❄ Frozen" }));
    if (t.shield) status.push(h("span", { class: "tag", text: "⛨ Shield" }));
    const card = h("article", { class: "team" + (tr.done ? " team-done" : "") + (members.length ? "" : " team-empty") },
      h("div", { class: "team-head" },
        h("div", { class: "team-name" }, h("span", { class: "gem g" + (t.idx % 10) }), h("h2", { text: t.name }), status),
        s === "lobby" ? h("span", { class: "room-now", text: `${members.length} joined` }) : h("span", { class: "team-score" }, h("b", { text: String(sc ? sc.score : 0) }), " pts")),
      s !== "lobby" ? h("p", { class: "room-now left", text: tr.done ? "Escaped" + (Game.bonusFor(t, S.teams) ? ` · +${Game.bonusFor(t, S.teams)} bonus` : "") : `Room ${ROMAN[t.section]} · ${lab.rooms[t.section].title}` }) : "",
      s !== "lobby" ? tr.el : "",
      s !== "lobby" && !tr.done && waiting.length && members.length > 1 ? h("p", { class: "waiting-line" }, h("span", { class: "muted", text: "Still working: " }), waiting.map((p) => p.name).join(", ")) : "",
      t.hint && !tr.done ? h("p", { class: "hint-sent", text: "Hint sent: " + t.hint }) : "",
      h("div", { class: "chips" }, members.map((p) => chip(p, t))),
      hintRow,
      h("div", { class: "team-foot" },
        s !== "lobby" && !tr.done && members.length ? h("button", { class: "btn btn-quiet sm", text: "Unlock next room", onclick: () => { if (confirm(`Skip ${t.name} ahead to the next room?`)) forceUnlock(t); } }) : h("span", {}),
        s === "lobby" ? h("button", { class: "btn btn-quiet sm", text: "Delete team", onclick: () => deleteTeam(t) }) : (sc ? h("span", { class: "rank", text: "#" + sc.rank }) : "")));
    return dropZone(t.id, card);
  }

  function soloBoard() {
    const ranked = Game.rankTeams(S.teams, S.players).filter((x) => x.members.length);
    const live = S.session.status !== "lobby";
    if (!live) return h("section", { class: "pool" }, h("p", { class: "eyebrow", text: `Joined · ${S.players.length}` }),
      h("div", { class: "chips" }, S.players.length ? S.players.map((p) => chip(p, S.teams.find((t) => t.id === p.team_id))) : h("p", { class: "muted", text: "Players appear here as they join." })));
    return h("section", { class: "board" }, ranked.map((x, i) => {
      const p = x.members[0]; const t = x.team; const tr = track(t, x.members);
      return h("div", { class: "brow" + (tr.done ? " done" : "") },
        h("span", { class: "brow-n", text: String(i + 1) }),
        h("span", { class: "brow-name", text: p.name }),
        h("div", { class: "brow-track" }, tr.el),
        h("span", { class: "brow-room muted", text: tr.done ? (p.exit_done ? "Done" : "Exit ticket") : "Room " + ROMAN[t.section] }),
        Game.frozen(t) ? h("span", { class: "tag tag-ice", text: "❄" }) : h("span", {}),
        h("span", { class: "brow-pts", text: String(x.score) }),
        simpToggle(p) || h("span", {}),
        h("button", { class: "chip-x show", type: "button", "aria-label": "Remove " + p.name, text: "×", onclick: () => kick(p) }));
    }));
  }

  const ordinal = (n) => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || "th");
  // ---------- Results ----------
  function resultsView() {
    const ranked = Game.rankTeams(S.teams, S.players).filter((x) => x.members.length);
    const teamName = (id) => (S.teams.find((t) => t.id === id) || {}).name || "—";
    const exit = lab.exit || [];
    const mcs = exit.filter((q) => q.type === "mc");
    const resp = exit.filter((q) => q.type === "response");
    const people = S.players.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
    const qLabel = (q) => q.level || "Q" + (exit.indexOf(q) + 1);
    const placeOf = (p) => { const i = ranked.findIndex((x) => x.team.id === p.team_id); return i >= 0 ? i + 1 : null; };
    const pdfFor = (p) => Report.download({ lab, player: p, teamName: teamName(p.team_id), place: placeOf(p) ? ordinal(placeOf(p)) : null, mode: S.session.mode, code: S.session.code });
    const table = h("table", { class: "results" },
      h("thead", {}, h("tr", {}, h("th", { text: "Student" }), solo() ? "" : h("th", { text: "Team" }), h("th", { text: "Points" }), mcs.map((q) => h("th", { text: qLabel(q) })), h("th", { text: "Exit" }), resp.map((q) => h("th", { class: "wide", text: qLabel(q) + " response" })), h("th", { text: "PDF" }))),
      h("tbody", {}, people.map((p) => {
        const ex = p.exit || {};
        const sc = mcs.filter((q) => ex[q.id] && ex[q.id].correct).length;
        return h("tr", { class: p.is_bot ? "is-bot" : "" },
          h("td", { text: p.name }), solo() ? "" : h("td", { text: teamName(p.team_id) }), h("td", { text: String(p.score || 0) }),
          mcs.map((q) => h("td", { class: ex[q.id] ? (ex[q.id].correct ? "ok" : "no") : "", text: ex[q.id] ? (ex[q.id].correct ? "\u2713" : "\u2717") + (ex[q.id].simplified ? " (S)" : "") : "\u2014" })),
          h("td", { text: p.exit_done ? `${sc}/${mcs.length}` : "Not done" }),
          resp.map((q) => h("td", { class: "wide", text: ex[q.id] ? (ex[q.id].simplified ? "(S) " : "") + ex[q.id].text : "" })),
          h("td", {}, h("button", { class: "btn btn-quiet sm", type: "button", text: "Download", onclick: () => pdfFor(p) })));
      })));
    const csv = () => {
      const rows = [["Student", "Team", "Points", ...mcs.map((q) => qLabel(q)), "Exit score", ...resp.map((q) => qLabel(q) + " response")]];
      people.filter((p) => !p.is_bot).forEach((p) => {
        const ex = p.exit || {};
        rows.push([p.name, solo() ? "" : teamName(p.team_id), p.score || 0, ...mcs.map((q) => (ex[q.id] ? (ex[q.id].correct ? "Correct" : "Wrong: " + ex[q.id].choice) + (ex[q.id].simplified ? " (simplified)" : "") : "")), p.exit_done ? mcs.filter((q) => ex[q.id] && ex[q.id].correct).length + "/" + mcs.length : "Not done", ...resp.map((q) => (ex[q.id] ? (ex[q.id].simplified ? "(simplified) " : "") + ex[q.id].text : ""))]);
      });
      const text = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n");
      const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "text/csv" })), download: `lab-${S.session.code}.csv` });
      document.body.append(a); a.click(); a.remove();
    };
    return h("section", { class: "results-wrap" },
      h("div", { class: "podium" }, ranked.map((x, i) => h("div", { class: "pod" },
        h("span", { class: "pod-n", text: String(i + 1) }),
        solo() ? h("span", {}) : h("span", { class: "gem g" + (x.team.idx % 10) }),
        h("span", { class: "pod-name", text: x.team.name }),
        h("span", { class: "muted", text: `${x.score} pts` + (x.bonus ? ` · incl. +${x.bonus} finish bonus` : "") + (x.team.finished_at ? "" : ` · Room ${ROMAN[Math.min(x.team.section, lab.rooms.length - 1)]}`) })))),
      h("p", { class: "muted small-note", text: (solo() ? "Points: 100 first try, 50 after a miss, −20 per hint, plus finish bonus." : "Team points = average of members' points + finish bonus (1st +300, 2nd +200, 3rd +100).") }),
      h("div", { class: "results-head" }, h("h2", { class: "display sm", text: "Students" }), h("button", { class: "btn btn-ghost sm", text: "Download spreadsheet (.csv)", onclick: csv })),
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
    const input = h("input", { class: "field field-code", type: "password", maxlength: "40", placeholder: "Password", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    const msg = h("p", { class: "form-err" });
    const form = h("form", { class: "host-start", onsubmit: async (e) => {
      e.preventDefault();
      if ((await sha(input.value.trim().toLowerCase())) === window.LAB_CONFIG.HOST_PIN_HASH) { Store.local.set(PIN_KEY, window.LAB_CONFIG.HOST_PIN_HASH); boot(); }
      else { msg.textContent = "Wrong password."; input.value = ""; input.focus(); }
    } },
      h("p", { class: "eyebrow", text: "Barwise Live Labs \u00b7 Teachers only" }),
      h("h1", { class: "display", text: "Host console" }),
      h("div", { class: "rule" }),
      h("label", { class: "lbl" }, "Department password", input), msg,
      h("button", { class: "btn btn-gold btn-lg", type: "submit", text: "Unlock" }),
      h("a", { class: "teacher-link", href: "index.html", text: "Back to the student page" }));
    app.append(h("main", { class: "stage center" }, form));
    input.focus();
  }

  function boot() {
    const need = window.LAB_CONFIG && window.LAB_CONFIG.HOST_PIN_HASH;
    if (need && Store.local.get(PIN_KEY) !== window.LAB_CONFIG.HOST_PIN_HASH) return pinView();
    const legacy = Store.local.get(SAVE);
    if (legacy && !Store.tab.get(SAVE)) Store.tab.set(SAVE, legacy);
    Store.local.del(SAVE);
    const saved = Store.tab.get(SAVE);
    const who = Store.local.get(TEACHER_KEY);
    (async () => {
      if (who) {
        const list = await loadTeachers();
        const t = list && list.find((x) => x.id === who.id);
        if (t && t.pin_hash && t.pin_hash === who.ok) { me = t; course = myCourses()[0] || "7"; }
        else Store.local.del(TEACHER_KEY);
      }
      if (!me) return pickTeacherView();
      if (saved && saved.sessionId) open(saved.sessionId); else startView();
    })();
  }
  boot();
})();
