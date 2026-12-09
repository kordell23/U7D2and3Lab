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

  // ---------- Language (English / Spanish), read-aloud, zoom ----------
  const LANG_KEY = "teamlab_lang";
  let lang = (() => { try { return sessionStorage.getItem(LANG_KEY) || "en"; } catch (e) { return "en"; } })();
  const langSubs = new Set();
  function setLang(l) { lang = l; try { sessionStorage.setItem(LANG_KEY, l); } catch (e) {} stopSpeak(); langSubs.forEach((f) => f(l)); }
  function loc(o, f) { if (lang === "es" && o && o.es && o.es[f] != null) return o.es[f]; return o ? o[f] : undefined; }
  const T_ = {
    en: { check: "Check answer", correct: "Correct.", skipped: "Skipped.", notQuite: "Not quite.", tryIn: (n) => `Try again in ${n}s.`, tryAgain: "Try again.", choose: "Choose an answer first.",
      tapSentence: "Tap a sentence in the reading to highlight it.", nHighlighted: (n) => `${n} sentence${n > 1 ? "s" : ""} highlighted.`, highlightFirst: "Highlight a sentence in the reading first.", onlyOne: "Highlight only the sentence that answers the question.",
      tapMap: "Tap an area on the map.", mapFirst: "Tap an area on the map first.", matchFirst: "Match every term first.", hint: "Hint", hintBtn: (n) => `Hint (\u2212${n} pts)`, frozen: "Your team is frozen. Hang on\u2026",
      inSpot: (a, b) => `${a} of ${b} are in the right spot.`, matchesRight: (a, b) => `${a} of ${b} matches are right.`, notEvery: "Not every choice is right yet.", typeAnswer: "Type your answer", write: "Write 1\u20133 sentences",
      listen: "Listen", stop: "Stop", zoom: "Zoom", simplify: "Simplify", simplified: "Simplified", unlocked: "Unlocked", lang: "Espa\u00f1ol",
      starts: (l, n) => `Clue: it starts with \u201c${l}\u201d and has ${n} letters.`, firstIs: (t) => `Clue: the first one is \u201c${t}.\u201d`, pairClue: (a, b) => `Clue: \u201c${a}\u201d goes with \u201c${b}.\u201d`, pickN: (n) => `Pick ${n}.`, paraClue: (n) => `Clue: look in paragraph ${n}. The others are dimmed.`,
      types: { mc: "Choose one", multi: "Select all", text: "Short answer", order: "Sequence", match: "Match", highlight: "Annotate", map: "Map", response: "Written response" },
      zones: { texas: "North of the Nueces", disputed: "Between the rivers", mexico: "South of the Rio Grande" }, selected: "Selected: " },
    es: { check: "Revisar respuesta", correct: "\u00a1Correcto!", skipped: "Saltada.", notQuite: "No es correcto.", tryIn: (n) => `Intenta de nuevo en ${n} s.`, tryAgain: "Intenta de nuevo.", choose: "Primero elige una respuesta.",
      tapSentence: "Toca una oraci\u00f3n de la lectura para resaltarla.", nHighlighted: (n) => `${n} oraci\u00f3n${n > 1 ? "es" : ""} resaltada${n > 1 ? "s" : ""}.`, highlightFirst: "Primero resalta una oraci\u00f3n de la lectura.", onlyOne: "Resalta solo la oraci\u00f3n que responde la pregunta.",
      tapMap: "Toca un \u00e1rea del mapa.", mapFirst: "Primero toca un \u00e1rea del mapa.", matchFirst: "Primero une todos los t\u00e9rminos.", hint: "Pista", hintBtn: (n) => `Pista (\u2212${n} pts)`, frozen: "Tu equipo est\u00e1 congelado. Espera\u2026",
      inSpot: (a, b) => `${a} de ${b} est\u00e1n en el lugar correcto.`, matchesRight: (a, b) => `${a} de ${b} parejas son correctas.`, notEvery: "No todas las opciones son correctas todav\u00eda.", typeAnswer: "Escribe tu respuesta", write: "Escribe 1 a 3 oraciones",
      listen: "Escuchar", stop: "Parar", zoom: "Ampliar", simplify: "Simplificar", simplified: "Simplificada", unlocked: "Desbloqueada", lang: "English",
      starts: (l, n) => `Pista: empieza con \u201c${l}\u201d y tiene ${n} letras.`, firstIs: (t) => `Pista: el primero es \u201c${t}.\u201d`, pairClue: (a, b) => `Pista: \u201c${a}\u201d va con \u201c${b}.\u201d`, pickN: (n) => `Elige ${n}.`, paraClue: (n) => `Pista: busca en el p\u00e1rrafo ${n}. Los otros est\u00e1n atenuados.`,
      types: { mc: "Elige una", multi: "Elige todas", text: "Respuesta corta", order: "Secuencia", match: "Unir", highlight: "Anotar", map: "Mapa", response: "Respuesta escrita" },
      zones: { texas: "Al norte del Nueces", disputed: "Entre los r\u00edos", mexico: "Al sur del r\u00edo Bravo (Grande)" }, selected: "Seleccionado: " },
  };
  const T = () => T_[lang] || T_.en;

  let speaking = null;
  function stopSpeak() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} if (speaking) { speaking.classList.remove("on"); speaking = null; } }
  function speak(text, btn) {
    if (!("speechSynthesis" in window)) return;
    if (speaking === btn) return stopSpeak();
    stopSpeak();
    const u = new SpeechSynthesisUtterance(text);
    const want = lang === "es" ? "es" : "en";
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(want + "-us")) || voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(want));
    if (v) u.voice = v;
    u.lang = want === "es" ? "es-US" : "en-US";
    u.rate = 0.92;
    u.onend = u.onerror = () => { if (speaking === btn) { btn && btn.classList.remove("on"); speaking = null; } };
    speaking = btn || null; if (btn) btn.classList.add("on");
    speechSynthesis.speak(u);
  }
  try { window.speechSynthesis && speechSynthesis.getVoices(); } catch (e) {}
  const zoomed = new Set();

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
  // Sentence ids come from the English text, so highlight answers work in both languages.
  function renderReading(room, host) {
    host.innerHTML = "";
    const sents = [];
    const esR = lang === "es" && room.es && Array.isArray(room.es.reading) ? room.es.reading : null;
    room.reading.forEach((para, pi) => {
      const alt = esR ? esR[pi] : null;
      if (typeof para === "object") {
        const id = "p" + pi + "s0";
        const q = alt && typeof alt === "object" && !Array.isArray(alt) ? alt : para;
        const span = h("span", { class: "sent", "data-sid": id, text: "\u201c" + q.quote + "\u201d" });
        sents.push({ id, text: para.quote, el: span });
        host.append(h("figure", { class: "pull", "data-p": pi }, h("blockquote", {}, span), h("figcaption", { text: "\u2014 " + (q.cite || para.cite) })));
      } else {
        const p = h("p", { "data-p": pi });
        const en = sentences(para);
        const show = Array.isArray(alt) && alt.length === en.length ? alt : en;
        en.forEach((s, si) => {
          const id = "p" + pi + "s" + si;
          const span = h("span", { class: "sent", "data-sid": id, text: show[si] });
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
    const t = T();
    const simp = !!ctx.simplified && !ctx.done;
    const card = h("section", { class: "q" + (ctx.done ? " q-done" : "") + (zoomed.has(q.id) && !ctx.done ? " q-zoom" : "") + (simp ? " q-simple" : ""), "data-type": q.type });
    const promptText = simp ? (loc(q, "simple") || loc(q, "prompt")) : loc(q, "prompt");
    const options = loc(q, "options"), items = loc(q, "items"), pairs = loc(q, "pairs"), hintText = loc(q, "hint");
    const meta = h("div", { class: "q-meta" }, h("span", { class: "q-num", text: String(number).padStart(2, "0") }), h("span", { class: "q-type", text: t.types[q.type] || "" }),
      simp ? h("span", { class: "q-badge", text: t.simplified }) : "");
    card.append(meta);
    const promptEl = h("h3", { class: "q-prompt", text: promptText });
    card.append(promptEl);
    const clue = h("p", { class: "q-clue", hidden: true });
    card.append(clue);
    const setClue = (txt) => { if (txt) { clue.textContent = txt; clue.hidden = false; } };
    const body = h("div", { class: "q-body" }); card.append(body);
    const foot = h("div", { class: "q-foot" }); card.append(foot);

    if (ctx.done) {
      body.append(h("div", { class: "q-solved", text: t.unlocked }));
      if (q.type === "highlight") markAnnotation(q, ctx);
      return { el: card };
    }

    // Support tools on every question
    const tools = h("div", { class: "q-tools" });
    const readBtn = h("button", { class: "tool", type: "button", title: t.listen, "aria-label": t.listen, onclick: () => {
      let txt = promptText;
      if (options && (q.type === "mc" || q.type === "multi")) txt += ". " + [...card.querySelectorAll(".opt-text")].map((e, i) => (q.type === "mc" ? String.fromCharCode(65 + i) + ". " : "") + e.textContent).join(". ");
      if (items && q.type === "order") txt += ". " + [...card.querySelectorAll(".order-text")].map((e) => e.textContent).join(". ");
      if (pairs && q.type === "match") txt += ". " + pairs.map((x) => x[0]).join(". ");
      if (!clue.hidden) txt += ". " + clue.textContent;
      speak(txt, readBtn);
    } }, h("span", { class: "tool-i", text: "\u{1F50A}" }), h("span", { class: "tool-t", text: t.listen }));
    const zoomBtn = h("button", { class: "tool" + (zoomed.has(q.id) ? " on" : ""), type: "button", title: t.zoom, onclick: () => {
      zoomed.has(q.id) ? zoomed.delete(q.id) : zoomed.add(q.id);
      card.classList.toggle("q-zoom", zoomed.has(q.id)); zoomBtn.classList.toggle("on", zoomed.has(q.id));
    } }, h("span", { class: "tool-i", text: "\u{1F50D}" }), h("span", { class: "tool-t", text: t.zoom }));
    const simpBtn = ctx.canSimplify && !simp && ctx.onSimplify ? h("button", { class: "tool", type: "button", title: t.simplify, onclick: () => { stopSpeak(); ctx.onSimplify(q.id, card); } },
      h("span", { class: "tool-i", text: "\u2702\uFE0F" }), h("span", { class: "tool-t", text: t.simplify })) : "";
    const langBtn = h("button", { class: "tool tool-lang", type: "button", title: t.lang, onclick: () => setLang(lang === "es" ? "en" : "es") },
      h("span", { class: "tool-i", text: lang === "es" ? "EN" : "ES" }), h("span", { class: "tool-t", text: t.lang }));
    tools.append(readBtn, zoomBtn, simpBtn, langBtn);
    card.insertBefore(tools, meta.nextSibling);

    let getAnswer; // returns {ok, detail}
    let exitValue;

    if (q.type === "mc" || q.type === "multi") {
      const multi = q.type === "multi";
      let order = shuffle(q.options.map((_, i) => i), ctx.seed + q.id);
      if (simp) {
        // Simplify: fewer wrong choices (keep every right one + 1 wrong one)
        const right = multi ? q.answer : [q.answer];
        const wrong = order.filter((i) => !right.includes(i));
        const keep = new Set(right.concat(wrong.slice(0, 1)));
        order = order.filter((i) => keep.has(i));
        if (multi) setClue(t.pickN(right.length));
      }
      const chosen = new Set();
      const list = h("div", { class: "opts" });
      order.forEach((i, pos) => {
        const btn = h("button", { class: "opt", type: "button", "aria-pressed": "false" },
          h("span", { class: "opt-key", text: multi ? "" : String.fromCharCode(65 + pos) }), h("span", { class: "opt-text", text: options[i] }));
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
          return { ok, detail: ok ? "" : t.notEvery };
        }
        return { ok: chosen.has(q.answer) };
      };
      exitValue = () => { const i = [...chosen][0]; return i == null ? null : { choice: q.options[i], correct: i === q.answer, simplified: simp || undefined }; };
    }

    else if (q.type === "text" || q.type === "response") {
      const input = q.type === "text"
        ? h("input", { class: "field", type: "text", placeholder: loc(q, "placeholder") || t.typeAnswer, autocomplete: "off", spellcheck: "false" })
        : h("textarea", { class: "field field-area", rows: "4", placeholder: t.write });
      if (simp && q.type === "text") { const a = String(loc(q, "accept")[0] || q.accept[0]); setClue(t.starts(a.charAt(0).toUpperCase(), a.replace(/[^\p{L}\p{N}]/gu, "").length)); }
      if (q.type === "text") input.addEventListener("keydown", (e) => { if (e.key === "Enter") card.querySelector(".btn-check")?.click(); });
      body.append(input);
      getAnswer = () => {
        const v = norm(input.value); if (!v) return { empty: true };
        const acc = q.accept.concat((q.es && q.es.accept) || []);
        return { ok: acc.some((a) => norm(a) === v) };
      };
      exitValue = () => ({ text: input.value.trim(), simplified: simp || undefined });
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
          list.append(h("li", { class: "order-item" }, h("span", { class: "order-n", text: ROMAN[pos] }), h("span", { class: "order-text", text: items[idx] }), h("span", { class: "order-mv" }, up, dn)));
        });
      };
      draw(); body.append(list);
      if (simp) setClue(t.firstIs(items[0]));
      getAnswer = () => {
        const right = cur.filter((v, i) => v === i).length;
        return { ok: right === cur.length, detail: right === cur.length ? "" : t.inSpot(right, cur.length) };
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
          h("span", { class: "m-badge", text: badge.get("L" + li) || "" }), h("span", { text: pairs[li][0] }))));
        right.forEach((ri) => {
          const owner = [...pairOf.entries()].find(([, r]) => r === ri);
          R.append(h("button", { type: "button", class: "chip-m right" + (owner ? " paired" : ""),
            onclick: () => { if (owner) { pairOf.delete(owner[0]); } else if (sel != null) { pairOf.set(sel, ri); sel = null; } draw(); } },
            h("span", { class: "m-badge", text: badge.get("R" + ri) || "" }), h("span", { text: pairs[ri][1] })));
        });
      };
      if (simp) { pairOf.set(0, 0); setClue(t.pairClue(pairs[0][0], pairs[0][1])); }
      draw();
      body.append(h("div", { class: "match" }, L, R));
      getAnswer = () => {
        if (pairOf.size < q.pairs.length) return { empty: true, msg: t.matchFirst };
        const right = [...pairOf.entries()].filter(([l, r]) => l === r).length;
        return { ok: right === q.pairs.length, detail: right === q.pairs.length ? "" : t.matchesRight(right, q.pairs.length) };
      };
    }

    else if (q.type === "highlight") {
      const want = sidsFor(q, ctx.reading.sents);
      const picked = new Set();
      const roomEl = ctx.reading.roomEl;
      roomEl.classList.add("annotating");
      const status = h("p", { class: "hl-status", text: t.tapSentence });
      body.append(status);
      if (simp && want.length) {
        const pIdx = want[0].match(/^p(\d+)/)[1];
        roomEl.querySelectorAll("[data-p]").forEach((el) => { if (el.dataset.p !== pIdx) el.classList.add("para-dim"); });
        setClue(t.paraClue(+pIdx + 1));
      }
      const handler = (e) => {
        const sp = e.target.closest(".sent"); if (!sp || sp.classList.contains("annotated")) return;
        const id = sp.dataset.sid;
        picked.has(id) ? picked.delete(id) : picked.add(id);
        sp.classList.toggle("picked", picked.has(id));
        status.textContent = picked.size ? t.nHighlighted(picked.size) : t.tapSentence;
      };
      roomEl.addEventListener("click", handler);
      card._cleanup = () => {
        roomEl.removeEventListener("click", handler);
        roomEl.classList.remove("annotating");
        roomEl.querySelectorAll(".sent.picked").forEach((s) => s.classList.remove("picked"));
        roomEl.querySelectorAll(".para-dim").forEach((el) => el.classList.remove("para-dim"));
      };
      getAnswer = () => {
        if (!picked.size) return { empty: true, msg: t.highlightFirst };
        const ok = picked.size === want.length && want.every((w) => picked.has(w));
        return { ok, detail: ok ? "" : (picked.size > want.length ? t.onlyOne : "") };
      };
    }

    else if (q.type === "map") {
      const svg = ctx.reading.roomEl.querySelector("svg.map");
      let chosen = null;
      const status = h("p", { class: "hl-status", text: t.tapMap });
      body.append(status);
      svg.classList.add("map-active");
      const NAMES = t.zones;
      const handler = (e) => {
        const z = e.target.closest(".map-zone"); if (!z) return;
        chosen = z.dataset.zone;
        svg.querySelectorAll(".map-zone").forEach((p) => p.classList.toggle("picked", p === z));
        status.textContent = t.selected + NAMES[chosen];
      };
      svg.addEventListener("click", handler);
      card._cleanup = () => { svg.removeEventListener("click", handler); svg.classList.remove("map-active"); svg.querySelectorAll(".picked").forEach((p) => p.classList.remove("picked")); };
      getAnswer = () => (chosen ? { ok: chosen === q.answer } : { empty: true, msg: t.mapFirst });
    }

    if (ctx.exit) return { el: card, value: exitValue || (() => null) };

    // Gate mode: check button, 5-second wait after every miss, hint after the first miss.
    const msg = h("p", { class: "q-msg", role: "status" });
    const btn = h("button", { class: "btn btn-gold btn-check", type: "button", text: t.check });
    const hintBox = h("div", { class: "q-hint", hidden: true });
    const hintBtn = h("button", { class: "btn btn-ghost sm btn-hint", type: "button", hidden: true, text: t.hintBtn((window.Game && Game.PTS.hint) || 20) });
    const showHintText = () => { hintBtn.hidden = true; hintBox.hidden = false; hintBox.innerHTML = ""; hintBox.append(h("span", { class: "q-hint-label", text: t.hint }), h("span", { text: hintText })); };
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
    card._skip = () => { finish(t.skipped); setTimeout(() => ctx.onCorrect(q.id, { skip: true }), 450); };
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      if (ctx.isFrozen && ctx.isFrozen()) { msg.className = "q-msg bad"; msg.textContent = t.frozen; return; }
      const r = getAnswer();
      if (r.empty) { msg.className = "q-msg"; msg.textContent = r.msg || t.choose; return; }
      if (r.ok) {
        finish(t.correct);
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
        if (left <= 0) { clearInterval(iv); btn.disabled = false; msg.textContent = r.detail || t.tryAgain; return; }
        msg.textContent = (r.detail ? r.detail + " " : t.notQuite + " ") + t.tryIn(left);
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
      if (k === 0 && !sp.querySelector(".anno-tag")) sp.prepend(h("span", { class: "anno-tag", text: loc(q, "tag") || q.tag || "Note" }));
    });
  }

  window.UI = { h, ROMAN, shuffle, renderReading, renderQuestion, renderMap, sentences, loc, T, speak, stopSpeak, setLang,
    get lang() { return lang; }, onLang(f) { langSubs.add(f); return () => langSubs.delete(f); } };
})();
