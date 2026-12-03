// Shared rendering: readings, the map, and every question type.
(function () {
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c))); });
    return el;
  };
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

  // Seeded shuffle so a student's option order stays put across refreshes.
  function seeded(seedStr) {
    let s = 0; for (const c of seedStr) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function shuffle(arr, seedStr) {
    const r = seeded(seedStr); const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Split a paragraph into sentences without breaking on "U.S." or "James K. Polk".
  function sentences(p) {
    const parts = p.split(/(?<=[.!?])\s+(?=[A-Z$"“])/);
    const out = [];
    parts.forEach((s) => {
      if (out.length && /(?:\b[A-Z]|\bSt|\bMr|\bDr)\.$/.test(out[out.length - 1])) out[out.length - 1] += " " + s;
      else out.push(s);
    });
    return out;
  }

  // ---------- Reading ----------
  function renderReading(room, host) {
    host.innerHTML = "";
    const sents = [];
    room.reading.forEach((para, pi) => {
      if (typeof para === "object") {
        const id = "p" + pi + "s0";
        const span = h("span", { class: "sent", "data-sid": id, text: "“" + para.quote + "”" });
        sents.push({ id, text: para.quote, el: span });
        host.append(h("figure", { class: "pull" }, h("blockquote", {}, span), h("figcaption", { text: "— " + para.cite })));
      } else {
        const p = h("p", {});
        sentences(para).forEach((s, si) => {
          const id = "p" + pi + "s" + si;
          const span = h("span", { class: "sent", "data-sid": id, text: s });
          sents.push({ id, text: s, el: span });
          p.append(span, " ");
        });
        host.append(p);
      }
    });
    if (room.map) host.append(renderMap(room.map));
    return sents;
  }
  function sidsFor(q, sents) {
    return q.find.map((f) => (sents.find((s) => s.text.includes(f)) || {}).id).filter(Boolean);
  }

  // ---------- Map (schematic) ----------
  const MAPS = {
    border: {
      zones: {
        texas: "M250,0 C270,40 310,80 370,120 S470,190 500,210 L540,130 L600,40 L600,0 Z",
        disputed: "M40,0 L250,0 C270,40 310,80 370,120 S470,190 500,210 L480,280 L476,340 C350,280 280,230 200,170 C120,110 70,50 40,0 Z",
        mexico: "M0,0 L40,0 C70,50 120,110 200,170 S350,280 476,340 L485,400 L0,400 Z",
      },
      water: "M600,40 L540,130 L500,210 L480,280 L476,340 L485,400 L600,400 Z",
      rivers: [
        { d: "M250,0 C270,40 310,80 370,120 S470,190 500,210", label: "Nueces River", x: 300, y: 112, r: 33 },
        { d: "M40,0 C70,50 120,110 200,170 S350,280 476,340", label: "Rio Grande", x: 215, y: 214, r: 36 },
      ],
      cities: [
        { x: 318, y: 34, n: "San Antonio" }, { x: 497, y: 206, n: "Corpus Christi" }, { x: 466, y: 332, n: "Brownsville" },
      ],
    },
  };
  function renderMap(key) {
    const m = MAPS[key];
    const NS = "http://www.w3.org/2000/svg";
    const s = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
    const svg = s("svg", { viewBox: "0 0 600 400", class: "map", role: "img", "aria-label": "Schematic map of South Texas showing the Nueces River and the Rio Grande" });
    svg.append(s("path", { d: m.water, class: "map-water" }));
    Object.entries(m.zones).forEach(([k, d]) => { const p = s("path", { d, class: "map-zone", "data-zone": k }); svg.append(p); });
    m.rivers.forEach((r) => {
      svg.append(s("path", { d: r.d, class: "map-river" }));
      const t = s("text", { x: r.x, y: r.y, class: "map-label river-label", transform: `rotate(${r.r} ${r.x} ${r.y})` }); t.textContent = r.label; svg.append(t);
    });
    m.cities.forEach((c) => {
      svg.append(s("circle", { cx: c.x, cy: c.y, r: 4, class: "map-city" }));
      const t = s("text", { x: c.x - 8, y: c.y - 9, class: "map-label", "text-anchor": "end" }); t.textContent = c.n; svg.append(t);
    });
    const g = s("text", { x: 548, y: 300, class: "map-label water-label", "text-anchor": "middle" }); g.textContent = "Gulf of"; svg.append(g);
    const g2 = s("text", { x: 548, y: 318, class: "map-label water-label", "text-anchor": "middle" }); g2.textContent = "Mexico"; svg.append(g2);
    return h("figure", { class: "map-wrap" }, svg, h("figcaption", { text: "Schematic map · not to scale" }));
  }

  // ---------- Questions ----------
  const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9$ ]/g, " ").replace(/\bthe\b/g, " ").replace(/\briver\b/g, " ").replace(/\s+/g, " ").trim();

  // Builds a question card. ctx: { seed, reading:{sents, roomEl}, onCorrect, done, exit }
  // In gate mode, returns {el}. In exit mode, returns {el, value()}.
  function renderQuestion(q, ctx, number) {
    const card = h("section", { class: "q" + (ctx.done ? " q-done" : ""), "data-type": q.type });
    const TYPE_LABEL = { mc: "Choose one", multi: "Select all", text: "Short answer", order: "Sequence", match: "Match", highlight: "Annotate", map: "Map", response: "Written response" };
    card.append(h("div", { class: "q-meta" }, h("span", { class: "q-num", text: String(number).padStart(2, "0") }), h("span", { class: "q-type", text: TYPE_LABEL[q.type] || "" })));
    card.append(h("h3", { class: "q-prompt", text: q.prompt }));
    const body = h("div", { class: "q-body" }); card.append(body);
    const foot = h("div", { class: "q-foot" }); card.append(foot);

    if (ctx.done) {
      body.append(h("div", { class: "q-solved", text: "Unlocked" }));
      if (q.type === "highlight") markAnnotation(q, ctx);
      return { el: card };
    }

    let getAnswer; // returns {ok, detail}
    let exitValue;

    if (q.type === "mc" || q.type === "multi") {
      const multi = q.type === "multi";
      const order = shuffle(q.options.map((_, i) => i), ctx.seed + q.id);
      const chosen = new Set();
      const list = h("div", { class: "opts" });
      order.forEach((i, pos) => {
        const btn = h("button", { class: "opt", type: "button", "aria-pressed": "false" },
          h("span", { class: "opt-key", text: multi ? "" : String.fromCharCode(65 + pos) }), h("span", { class: "opt-text", text: q.options[i] }));
        if (multi) btn.classList.add("opt-check");
        btn.addEventListener("click", () => {
          if (multi) { chosen.has(i) ? chosen.delete(i) : chosen.add(i); }
          else { chosen.clear(); chosen.add(i); }
          list.querySelectorAll(".opt").forEach((b, k) => b.setAttribute("aria-pressed", chosen.has(order[k]) ? "true" : "false"));
        });
        list.append(btn);
      });
      body.append(list);
      getAnswer = () => {
        if (!chosen.size) return { empty: true };
        if (multi) {
          const want = new Set(q.answer);
          const ok = chosen.size === want.size && [...chosen].every((x) => want.has(x));
          return { ok, detail: ok ? "" : "Not every choice is right yet." };
        }
        return { ok: chosen.has(q.answer) };
      };
      exitValue = () => { const i = [...chosen][0]; return i == null ? null : { choice: q.options[i], correct: i === q.answer }; };
    }

    else if (q.type === "text" || q.type === "response") {
      const input = q.type === "text"
        ? h("input", { class: "field", type: "text", placeholder: q.placeholder || "Type your answer", autocomplete: "off", spellcheck: "false" })
        : h("textarea", { class: "field field-area", rows: "4", placeholder: "Write 1–3 sentences" });
      if (q.type === "text") input.addEventListener("keydown", (e) => { if (e.key === "Enter") card.querySelector(".btn-check")?.click(); });
      body.append(input);
      getAnswer = () => {
        const v = norm(input.value); if (!v) return { empty: true };
        return { ok: q.accept.some((a) => norm(a) === v) };
      };
      exitValue = () => ({ text: input.value.trim() });
    }

    else if (q.type === "order") {
      let cur = shuffle(q.items.map((_, i) => i), ctx.seed + q.id);
      if (cur.every((v, i) => v === i)) cur = cur.slice(1).concat(cur[0]);
      const list = h("ol", { class: "order" });
      const draw = () => {
        list.innerHTML = "";
        cur.forEach((idx, pos) => {
          const up = h("button", { class: "mv", type: "button", "aria-label": "Move up", disabled: pos === 0, text: "↑", onclick: () => { [cur[pos - 1], cur[pos]] = [cur[pos], cur[pos - 1]]; draw(); } });
          const dn = h("button", { class: "mv", type: "button", "aria-label": "Move down", disabled: pos === cur.length - 1, text: "↓", onclick: () => { [cur[pos + 1], cur[pos]] = [cur[pos], cur[pos + 1]]; draw(); } });
          list.append(h("li", { class: "order-item" }, h("span", { class: "order-n", text: ROMAN[pos] }), h("span", { class: "order-text", text: q.items[idx] }), h("span", { class: "order-mv" }, up, dn)));
        });
      };
      draw(); body.append(list);
      getAnswer = () => {
        const right = cur.filter((v, i) => v === i).length;
        return { ok: right === cur.length, detail: right === cur.length ? "" : `${right} of ${cur.length} are in the right spot.` };
      };
    }

    else if (q.type === "match") {
      const left = shuffle(q.pairs.map((_, i) => i), ctx.seed + q.id + "L");
      const right = shuffle(q.pairs.map((_, i) => i), ctx.seed + q.id + "R");
      const pairOf = new Map(); // leftIdx -> rightIdx
      let sel = null;
      const L = h("div", { class: "match-col" }), R = h("div", { class: "match-col" });
      const draw = () => {
        let n = 0; const badge = new Map();
        left.forEach((li) => { if (pairOf.has(li)) badge.set("L" + li, ++n), badge.set("R" + pairOf.get(li), n); });
        L.innerHTML = ""; R.innerHTML = "";
        left.forEach((li) => L.append(h("button", { type: "button", class: "chip-m" + (sel === li ? " sel" : "") + (pairOf.has(li) ? " paired" : ""),
          onclick: () => { if (pairOf.has(li)) { pairOf.delete(li); sel = null; } else sel = sel === li ? null : li; draw(); } },
          h("span", { class: "m-badge", text: badge.get("L" + li) || "" }), h("span", { text: q.pairs[li][0] }))));
        right.forEach((ri) => {
          const owner = [...pairOf.entries()].find(([, r]) => r === ri);
          R.append(h("button", { type: "button", class: "chip-m right" + (owner ? " paired" : ""),
            onclick: () => { if (owner) { pairOf.delete(owner[0]); } else if (sel != null) { pairOf.set(sel, ri); sel = null; } draw(); } },
            h("span", { class: "m-badge", text: badge.get("R" + ri) || "" }), h("span", { text: q.pairs[ri][1] })));
        });
      };
      draw();
      body.append(h("div", { class: "match" }, L, R));
      getAnswer = () => {
        if (pairOf.size < q.pairs.length) return { empty: true, msg: "Match every term first." };
        const right = [...pairOf.entries()].filter(([l, r]) => l === r).length;
        return { ok: right === q.pairs.length, detail: right === q.pairs.length ? "" : `${right} of ${q.pairs.length} matches are right.` };
      };
    }

    else if (q.type === "highlight") {
      const want = sidsFor(q, ctx.reading.sents);
      const picked = new Set();
      const roomEl = ctx.reading.roomEl;
      roomEl.classList.add("annotating");
      const status = h("p", { class: "hl-status", text: "Tap a sentence in the reading to highlight it." });
      body.append(status);
      const handler = (e) => {
        const sp = e.target.closest(".sent"); if (!sp || sp.classList.contains("annotated")) return;
        const id = sp.dataset.sid;
        picked.has(id) ? picked.delete(id) : picked.add(id);
        sp.classList.toggle("picked", picked.has(id));
        status.textContent = picked.size ? `${picked.size} sentence${picked.size > 1 ? "s" : ""} highlighted.` : "Tap a sentence in the reading to highlight it.";
      };
      roomEl.addEventListener("click", handler);
      card._cleanup = () => {
        roomEl.removeEventListener("click", handler);
        roomEl.classList.remove("annotating");
        roomEl.querySelectorAll(".sent.picked").forEach((s) => s.classList.remove("picked"));
      };
      getAnswer = () => {
        if (!picked.size) return { empty: true, msg: "Highlight a sentence in the reading first." };
        const ok = picked.size === want.length && want.every((w) => picked.has(w));
        return { ok, detail: ok ? "" : (picked.size > want.length ? "Highlight only the sentence that answers the question." : "") };
      };
    }

    else if (q.type === "map") {
      const svg = ctx.reading.roomEl.querySelector("svg.map");
      let chosen = null;
      const status = h("p", { class: "hl-status", text: "Tap an area on the map." });
      body.append(status);
      svg.classList.add("map-active");
      const NAMES = { texas: "North of the Nueces", disputed: "Between the rivers", mexico: "South of the Rio Grande" };
      const handler = (e) => {
        const z = e.target.closest(".map-zone"); if (!z) return;
        chosen = z.dataset.zone;
        svg.querySelectorAll(".map-zone").forEach((p) => p.classList.toggle("picked", p === z));
        status.textContent = "Selected: " + NAMES[chosen];
      };
      svg.addEventListener("click", handler);
      card._cleanup = () => { svg.removeEventListener("click", handler); svg.classList.remove("map-active"); svg.querySelectorAll(".picked").forEach((p) => p.classList.remove("picked")); };
      getAnswer = () => (chosen ? { ok: chosen === q.answer } : { empty: true, msg: "Tap an area on the map first." });
    }

    if (ctx.exit) return { el: card, value: exitValue || (() => null) };

    // Gate mode: check button, 5-second wait after every miss, hint after the first miss.
    const msg = h("p", { class: "q-msg", role: "status" });
    const btn = h("button", { class: "btn btn-gold btn-check", type: "button", text: "Check answer" });
    const hintBox = h("div", { class: "q-hint", hidden: true });
    const hintBtn = h("button", { class: "btn btn-ghost sm btn-hint", type: "button", hidden: true, text: `Hint (\u2212${(window.Game && Game.PTS.hint) || 20} pts)` });
    const showHintText = () => { hintBtn.hidden = true; hintBox.hidden = false; hintBox.innerHTML = ""; hintBox.append(h("span", { class: "q-hint-label", text: "Hint" }), h("span", { text: q.hint })); };
    const st = ctx.state || {};
    if (q.hint && st.h) showHintText(); else if (q.hint && st.m) hintBtn.hidden = false;
    hintBtn.addEventListener("click", () => { showHintText(); ctx.onHint && ctx.onHint(q.id); });
    foot.append(msg, hintBtn, btn);
    card.append(hintBox);
    const finish = (label) => {
      card._cleanup && card._cleanup();
      card.classList.add("q-correct");
      msg.className = "q-msg good"; msg.textContent = label;
      btn.remove(); hintBtn.remove();
    };
    card._skip = () => { finish("Skipped."); setTimeout(() => ctx.onCorrect(q.id, { skip: true }), 450); };
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      if (ctx.isFrozen && ctx.isFrozen()) { msg.className = "q-msg bad"; msg.textContent = "Your team is frozen. Hang on\u2026"; return; }
      const r = getAnswer();
      if (r.empty) { msg.className = "q-msg"; msg.textContent = r.msg || "Choose an answer first."; return; }
      if (r.ok) {
        finish("Correct.");
        if (q.type === "highlight") markAnnotation(q, ctx);
        if (q.type === "map") ctx.reading.roomEl.querySelector(`.map-zone[data-zone="${q.answer}"]`)?.classList.add("revealed");
        setTimeout(() => ctx.onCorrect(q.id), 650);
        return;
      }
      ctx.onMiss && ctx.onMiss(q.id);
      if (q.hint && hintBox.hidden) hintBtn.hidden = false;
      card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      const until = Date.now() + (ctx.lockout || 5) * 1000;
      btn.disabled = true;
      msg.className = "q-msg bad";
      const tick = () => {
        const left = Math.ceil((until - Date.now()) / 1000);
        if (left <= 0) { clearInterval(iv); btn.disabled = false; msg.textContent = r.detail || "Try again."; return; }
        msg.textContent = (r.detail ? r.detail + " " : "Not quite. ") + `Try again in ${left}s.`;
      };
      const iv = setInterval(tick, 250); tick();
    });
    return { el: card };
  }

  function markAnnotation(q, ctx) {
    const ids = sidsFor(q, ctx.reading.sents);
    ids.forEach((id, k) => {
      const sp = ctx.reading.roomEl.querySelector(`.sent[data-sid="${id}"]`); if (!sp) return;
      sp.classList.add("annotated");
      if (k === 0 && !sp.querySelector(".anno-tag")) sp.prepend(h("span", { class: "anno-tag", text: q.tag || "Note" }));
    });
  }

  window.UI = { h, ROMAN, shuffle, renderReading, renderQuestion, renderMap };
})();
