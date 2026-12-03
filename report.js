// One-page results PDF for a student: points, how the rooms went, and their exit ticket.
(function () {
  const LEVEL_ORDER = ["Approaches", "Meets", "Masters"];

  function stats(lab, p) {
    let firstTry = 0, missed = 0, hints = 0, skipped = 0, answered = 0;
    lab.rooms.forEach((r) => r.questions.forEach((q) => {
      const st = (p.qstate || {})[q.id] || {};
      const done = Game.has(p.answers, q.id);
      if (done) { answered++; if (p.answers[q.id] === 0) skipped++; else if (!st.m) firstTry++; }
      if (st.m) missed++;
      if (st.h) hints++;
    }));
    const total = lab.rooms.reduce((a, r) => a + r.questions.length, 0);
    return { firstTry, missed, hints, skipped, answered, total };
  }

  function correctText(q) {
    if (q.type === "mc") return q.options[q.answer];
    if (q.type === "multi") return q.answer.map((i) => q.options[i]).join("; ");
    if (q.type === "text") return q.accept[0];
    return "";
  }

  function build(info) {
    const { lab, player: p, teamName, place, mode, code } = info;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "pt", format: "letter" });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    const M = 54; let y = M;
    const need = (n) => { if (y + n > H - M) { doc.addPage(); y = M; } };
    const text = (str, size, style, gap) => {
      doc.setFont("helvetica", style || "normal"); doc.setFontSize(size);
      const lines = doc.splitTextToSize(String(str), W - M * 2);
      lines.forEach((ln) => { need(size * 1.35); doc.text(ln, M, y); y += size * 1.35; });
      y += gap || 0;
    };
    const rule = () => { need(14); doc.setDrawColor(0); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 16; };

    text(lab.title, 20, "bold", 2);
    text("Learning Lab Results", 12, "normal", 10);
    rule();
    const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    text(`Name: ${p.name}`, 12, "bold");
    text(`Date: ${date}     Game code: ${code}`, 11);
    text(mode === "solo" ? "Mode: Solo race" : `Team: ${teamName || "-"}`, 11, "normal", 8);

    const s = stats(lab, p);
    text("Points", 14, "bold", 2);
    text(`Total points: ${p.score || 0}` + (place ? `     Final place: ${place}` : ""), 12);
    text(`Questions answered: ${s.answered} of ${s.total}`, 11);
    text(`Right on the first try: ${s.firstTry}     Missed at least once: ${s.missed}     Hints used: ${s.hints}` + (s.skipped ? `     Skipped: ${s.skipped}` : ""), 11, "normal", 10);
    rule();

    text("Exit Ticket", 14, "bold", 6);
    const ex = p.exit || {};
    (lab.exit || []).forEach((q, i) => {
      const v = ex[q.id];
      text(`${i + 1}. ${q.prompt}`, 11.5, "bold", 2);
      if (!v) { text("No answer.", 11, "italic", 10); return; }
      if (v.text !== undefined) { text("Answer: " + (v.text || "(blank)"), 11, "normal", 10); return; }
      text("Answer: " + v.choice, 11);
      text(v.correct ? "Correct" : `Incorrect. Correct answer: ${correctText(q)}`, 11, v.correct ? "bold" : "normal", 10);
    });
    if (!(lab.exit || []).length) text("This lab had no exit ticket.", 11, "italic");
    return doc;
  }

  function download(info) {
    const doc = build(info);
    const safe = (info.player.name || "student").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
    doc.save(`${safe}-lab-results.pdf`);
  }

  window.Report = { download, LEVEL_ORDER };
})();
